# Durable format

The on-disk format of the dsh-rewind checkpoint store, pinned as a spec. The
implementation is `src/snapshot-format.ts` (naming and codecs), `src/snapshot.ts`
(lifecycle) and `src/snapshot-fs.ts` (byte-level guarantees); this document is
the reference for what readers may rely on and what a future incompatible change
must do. If the code and this spec disagree, the code wins and this spec is a
bug.

## State root

The default snapshot root is `<dsh home>/rewind-snapshots/`. The plugin uses the configured `dshHome`, then a nonblank `DSH_HOME`, then `~/.dsh`. An explicit `snapshotDir` selects the entire root. Use a directory dedicated to this store. New directories request mode `0700` and new files request `0600` on POSIX. Windows uses inherited ACLs.

```
<root>/
└── <sessionId>/                        # safeSessionId(sessionId)
    ├── meta.json                       # store format + DSH session format
    ├── checkpoints/
    │   ├── <safe(messageId)>-<hash8>.json
    │   └── …
    └── versions/
        ├── 3f2a1b2c3d4e5f60@v1
        ├── 3f2a1b2c3d4e5f60@v2
        └── 9c1e8d7f6a5b4c3d@v1
```

Old snapshot members may exist in the same session directory; this build never
reads them (see [Old data](#old-data)).

- Normal DSH session IDs (lowercase UUIDs) retain their directory names. Portable lowercase IDs up to 180 characters also retain their names. Other IDs, including case variants, trailing dots and Windows device names, map to `~` followed by the full SHA-256 digest. Previous ambiguous directories are left in place for manual review.
- A checkpoint file is named from its message id:
  `safeFileId(messageId)` plus an 8-hex digest of the unsanitized id. The stem is capped at 180 characters and device basenames are prefixed with an underscore. The digest
  keeps two ids that sanitize to the same name (e.g. `a:b` / `a_b`) from
  colliding. Readers do not infer a message id from a file name.
- Version file names are restricted to `[0-9a-f]{16}@v[1-9][0-9]*`; every store
  path is joined inside the session directory and nowhere else.
- `hash8` is the first eight hex digits of SHA-256; `pathHash` in a version name
  is the first sixteen hex digits.

## `meta.json`

```jsonc
{ "store": 3, "sessionFormat": 4 }
```

- `store` is this plugin's store format. A value **above** the supported version
  makes the whole file store fail closed: nothing is read, written or restored,
  while conversation rewind keeps working.
- `sessionFormat` is the DSH session format (`session.header.version`) the
  manifests were anchored under. When it does not match the current session, the
  new storage is discarded.
- The file is written atomically (temp + rename) and is created at the first
  checkpoint, not for an empty session.

Load decision:

| On disk | Result |
| --- | --- |
| no session directory | empty store; nothing to do |
| no `meta.json`, but `checkpoints/` or `versions/` exists | discard the new storage and warn |
| unreadable `meta.json` (an IO/permission error, not absence) | load fails closed; nothing is discarded |
| corrupt or structurally invalid `meta.json` | recover only when recognizable checkpoint or version files establish ownership. Otherwise preserve the directory and mark file rewind unavailable |
| `store > 3` | mark the session unavailable (fail-closed); new storage is kept untouched |
| `store !== 3`, or `sessionFormat` mismatch | discard the new storage and warn; old members are untouched |
| valid and matching | load `checkpoints/`, prune orphans, retain 100, GC |

"Discard the new storage" removes exactly `meta.json`, `checkpoints/` and
`versions/`; it never touches old snapshot members. If either storage directory contains unrecognized entries, cleanup stops before deleting any files.

## Checkpoint file

One JSON file per user message, named
`<safe(messageId)>-<hash8>.json`:

```ts
interface CheckpointJson {
  store: 3                    // must equal this store version
  messageId: string           // the DSH UserMessage.id; the lookup key
  time: number                // monotonic epoch-ms order key
  files: Record<string, FileState>
}

interface FileState {
  v: number                   // per-path version, positive, monotonic, never reused
  blob: string | null         // version file name; null = the file did not exist
  size?: number               // present exactly when blob is non-null
  mode?: number               // captured permission bits (0..0o7777)
  parent?: string             // parent-directory realpath at capture (location pin)
}
```

Semantics:

- **Dense manifest.** Every path tracked at that message boundary has a row.
  `files` is the tracked set at that moment, not a delta against the previous
  message.
- **What the manifest means.** It is the state at the moment the step that
  claimed the message was admitted — before the step appended the message and
  before any model call or tool ran. A path first touched later in that step is
  appended to the current checkpoint (the batch's last message) with its
  **pre-touch** state and `v: 1`; `blob: null` records a creation. An earlier
  message in the same batch recovers it through the v1 fallback. The manifest is
  rewritten atomically.
- **The key is the message id.** `agent/pre-step` runs before `user/message` is
  appended, so no seq exists at capture time. A reader maps a target seq to its
  `user/message` event, then to `data.id`, then to the checkpoint file.
- **`time`** is strictly increasing within a session and within one admitted
  batch. It orders the retention window and the v1 fallback; a reader sorts by
  `time`, then by file name for ties.
- **`files` keys are absolute paths** as resolved by the session's own
  write-class tool calls.
- **`blob`** names a version file; `null` means the file did not exist at that
  point, so a restore deletes it. `size` is present exactly when `blob` is
  non-null. `v` advances only when the recorded state really changes, and is
  retained across `null` rows so a delete-then-recreate never reuses an earlier
  version number.
- **`parent`** is the location pin: where `dirname(path)` resolved at capture,
  or where a missing directory would resolve (the nearest surviving ancestor's
  realpath plus the missing segments). This build writes it on every row. A row
  without a pin is structurally readable but not actionable: restore planning
  skips it with reason `parent`, and never follows it.
- `mode` never decides an action; a permission-only difference is a no-op. The ordinary permission bits are applied to the completed temporary file during a content restore.

Restore semantics — the target row, the v1 fallback for a path first tracked
later, the traversal set, and the skip reasons — are specified in the
[file-rewind tracking boundary](compat/tracking-boundary.md).

### Validation

A checkpoint is parsed **all-or-nothing**: any malformed row drops the whole
checkpoint (a partially trusted manifest could plan a wrong action for a path it
does not describe). A checkpoint that fails parsing, or whose `messageId` is not
present in the session log (an orphan left by a crash between the checkpoint
write and the message append), is deleted on load.

Fields are validated as follows:

- `store` must equal `3`; `messageId` is a non-empty string; `time` is a finite,
  non-negative number; `files` is a plain object whose keys are absolute paths.
- `v` is a positive safe integer.
- `blob` is `null` or the exact version name for this path and `v`. `size` must be
  absent when `blob` is `null`, and a non-negative safe integer otherwise.
- `mode`, when present, is an integer in `0..0o7777`.
- `parent`, when present, is an absolute path.

Unknown JSON fields are ignored. A version file that is missing, not a regular
file, or whose `stat().size` differs from `size` is a per-file failure at
restore time — never a reason to write or delete.

## Version file

A version file holds the raw bytes of one path at one version:

- content is the file's bytes, stored verbatim (never through a JS string, so
  binary and non-UTF-8 content round-trips);
- the name is `<pathHash>@v<N>`, where
  `pathHash = sha256(absolutePath).hex().slice(0, 16)` and `N` is the `v` from
  the row;
- a version may be referenced by any number of checkpoints. The store writes it
  once and the manifests only hold the name;
- writing streams raw bytes to a fresh owner-only temporary file in `versions/`, followed by `rename`;
- the copy's size is recorded as `FileState.size`. A reader refuses a version
  whose size no longer matches.

Because content is shared, a checkpoint row that did not change reuses the same
`blob` from the previous checkpoint (refreshing only `mode` / `parent`); a new
version is written only when the content differs.

## Write guarantees

- **Atomic JSON.** Every checkpoint and metadata write exclusively creates a sibling named `.dsh-rewind-<random UUID>.tmp`, completes the write and renames it over the target. Readers ignore temporary files. Store GC reclaims leftovers.
- **Atomic versions.** A manifest references a version only after the complete version has been renamed into place. A read checks the opened file's identity, link count and size. File copying uses bounded chunks.
- **Atomic restore.** The store opens a fresh temporary file in the recorded directory, verifies the byte count, rechecks the destination, applies ordinary permission bits and renames the completed file. It reports failures per file. A crash may leave a temporary file beside a workspace target.
- **No fsync.** A power loss may lose the last rename. The next message boundary
  rebuilds the checkpoint and an unreferenced version becomes GC garbage; a
  target file is still never left half-written.

## Retention and GC

The store keeps the newest **100** checkpoints per session, measured by `time`.

After each new checkpoint, and on load:

1. retain the newest 100 manifests;
2. compute `keep` = the union of every non-null `blob` referenced by a retained
   manifest;
3. delete every version not in `keep`;
4. delete checkpoint files not in the retained set, and leftover `*.tmp` files
   in `checkpoints/` and `versions/`, and the plugin’s metadata temps in the session directory.

This is pure reference counting: a version shared by several checkpoints lives
until the last retained manifest that references it is gone. There is no
first-version retention (the v1 fallback row always lies in the window) and no
journal pin — there is no journal. A crash during GC can only leave garbage; it
never deletes a referenced version.

Load drops malformed and orphan checkpoints, retains the newest 100, runs one
GC, sets the tracked set from the newest manifest, and leaves the current
checkpoint undefined until the next admitted step creates a new one.

The opt-in stale-session sweep reads the metadata and checks the directory layout before collecting a current-format session. See [snapshot auto-cleanup](snapshot-auto-cleanup.md).

## Old data

Legacy numeric anchors, `store`, `format` and other retired store members may coexist with current snapshots. The sweep skips directories containing those members. They can be reviewed and removed manually by the owner.

## Versioning policy

`meta.store` and `meta.sessionFormat` are independent. A `store` above 3 fails
the file store closed while the conversation rewind still works; a lower store,
or a `sessionFormat` mismatch, discards the new storage only. A future
incompatible format raises `store` or moves the state root and ships an explicit
migration tool; this build performs no migration.
