# Changelog

## [0.25.2-fork.1] - 2026-11-30

- Add support for DSH `0.2.2-alpha.3` alongside the existing release range.
- Add an updater that builds and checks the fork before installing it in the selected profile.
- The fork ships English only and builds from a local checkout.
- New file snapshots require explicit opt-in. Same-origin rewind requests reject redirects and bypass caches.

## [0.25.1] - 2026-11-30

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported

### Bug Fixes

- **A rewind's wait for the session to go idle no longer outlasts the client's timeout.** The engine waited up to 15 seconds while the client gave up after 8, so a slow but valid rewind could finish on the host after the client had reported a transport failure, and a retry then hit `head-changed`. The default budget is now 5 seconds, leaving room for planning, the response and the file restore. @SiriLee
- **On a multi-view page the refill no longer picks another session's composer.** The empty-draft guard and the DOM fallback took the first input field in the document, so they could read or write another session's composer; the lookup now goes through the conversation root's session marker, and the refill, retract, anchor and hint paths carry the known session id. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.25.0...v0.25.1

## [0.25.0] - 2026-11-28

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported

### New Features

- **File checkpoints now record `apply_patch` mutations too.** Only Write and Edit single-file paths were recorded before, so files created, updated, moved or deleted by `apply_patch` were missing from the record and could not be restored by a rewind; the plugin now parses each affected path from the patch headers (including destinations that do not exist yet), so a rewind restores the updates and deletes what was created. @SiriLee

### Chores

- **Align the compatibility target with DSH `0.2.3-alpha.3`.** The audit target and the `@deepseek-ai/*` devDependencies move to 0.2.3-alpha.3, and the client toolchain adopts React 19; the `engines.dsh` range stays `>=0.2.2-rc.1 <0.3.0-0`. @SiriLee
- **Remove the `/snapshot-auto-cleanup` command and its manual cleanup entry.** The command was a low-frequency manual trigger that required host-side command registration, argument parsing, localized messages and config writes; removing it leaves the automatic path as the only cleanup surface, narrowing the host-side footprint and reducing maintenance. To adjust cleanup, edit the switch and cutoff in the plugin settings card or profile config; to clear a specific session's snapshots, stop the host and delete that session's directory under the default `<dsh home>/rewind-snapshots/` store. (#104) @SiriLee
- **Remove the automatic cleanup's 24-hour throttle config and its `snapshot-cleanup-last-sweep.json` state file.** Cleanup now runs once per plugin mount, on the first session activity, and sweeps directly by idle days, so restarts no longer depend on an on-disk timer. `autoSweepIntervalMs` is retired (an old config's value is ignored), the old `<dsh home>/snapshot-cleanup-last-sweep.json` is no longer written and can be deleted manually. (#104) @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.24.1...v0.25.0

## [0.24.1] - 2026-11-24

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported

### Bug Fixes

- **When the host catalog reports a same-name command, only that command yields; the `/` panel no longer disappears as a whole (#102).** DSH treats a client command that shares a host name as fatal, so one collision drops the entire `/` command source. This release reads the host catalog when the main-view session opens or its agent preset changes and yields per name: when the host owns `/rewind`, only `/rewind` is hidden, `/undo` and the rest keep working, and the host row remains with its argument-taking invocations still handled by the host. A failed or superseded read keeps the previous decision. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.24.0...v0.24.1

## [0.24.0] - 2026-11-23

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported

### New Features

- **Another plugin can add, take over, or hide the rewind commands.** The claimant can add its own commands, replace `/rewind` and `/undo`, or hide those two; ending the takeover restores this plugin's commands. The docs are updated. (#101) @slev-agent @SiriLee

### Chores

- **`/rewind` and `/undo` are registered by the client half now.** The host registers only `/snapshot-auto-cleanup`, and the `rewind` name is no longer exclusive to this plugin. (#101) @slev-agent @SiriLee
- **Align the compatibility target with DSH `0.2.3-alpha.2`.** The audit target and the `@deepseek-ai/*` devDependencies move to `0.2.3-alpha.2`; the interfaces this plugin depends on are unchanged, and the `engines.dsh` range stays `>=0.2.2-rc.1 <0.3.0-0`. @SiriLee
- **The plugin's own Node floor is gone.** The Node version is declared by DSH, so the plugin no longer restricts it separately. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.23.0...v0.24.0

## [0.23.0] - 2026-11-21

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported

### New Features

- **The plugin now publishes a v1 engine contract, so other plugins or UIs can drive a rewind over the same routes.** `GET /api/dsh-rewind/v1/health`, `POST /api/dsh-rewind/v1/preview` and `POST /api/dsh-rewind/v1/commit` cover the `conversation` and `files` effects independently, with a fixed code set and compatibility only within the major version; the contract and its integration guide live under `docs/contracts/` and are not shipped in the tarball. The plugin's own button, commands and panel are its first caller. (#99) @slev-agent @SiriLee

### Chores

- **Align the compatibility target with DSH `0.2.2-rc.5`.** The audit target and the `@deepseek-ai/*` devDependencies move to rc.5 (rc.4 was a version-only release for this plugin, rc.5 only changes the web search default); the `engines.dsh` range stays `>=0.2.2-rc.1 <0.3.0-0`. @SiriLee
- **Two defensive hardenings.** The text and images a rewind withdraws are captured before it runs instead of relying on the read that follows, and a `/rewind` command decoration taken by another plugin costs only that popup instead of aborting the client assembly. (#95) (#97) @abworks-dev

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.22.2...v0.23.0

## [0.22.2] - 2026-11-14

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported

### Bug Fixes

- **The rewind panel is no longer painted outside the viewport on Firefox.** Firefox resolves the panel's anchor in the message scroller's content space, so after scrolling the panel lands off-screen; on Firefox this release falls back to the trigger's rect when the official CSS has already put the panel out of the viewport, and otherwise does nothing. A pinned panel no longer follows scroll or zoom, and the fallback is removed once Firefox or the host is fixed. @SiriLee

### Chores

- **Align the compatibility target with DSH `0.2.2-rc.3`.** The compatibility audit target moves to rc.3, which does not touch the interfaces this plugin depends on; the `engines.dsh` range stays `>=0.2.2-rc.1 <0.3.0-0`. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.22.1...v0.22.2

## [0.22.1] - 2026-11-12

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported

### Improvements

- **The rewind panel now uses the same CSS anchor positioning as the host stat dialog.** It follows its trigger through scrolling, zooming, and content reflow instead of being clamped to the viewport edge; this requires browser support for CSS Anchor Positioning, the mechanism the official DSH 0.2.2 UI uses. @SiriLee

### Chores

- **Align the compatibility target with DSH `0.2.2-rc.2`.** The compatibility audit target moves to rc.2; the `engines.dsh` range stays `>=0.2.2-rc.1 <0.3.0-0`. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.22.0...v0.22.1

## [0.22.0] - 2026-11-11

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported

### New Features

- **File checkpoints now use the per-user-message checkpoint model.** Each user message (steering included) gets one dense checkpoint of every tracked file's state; external changes enter the record at the next message boundary. "Store only on change" applies to the actual backup: an unchanged file keeps its record and only reuses the version, without a new copy; each session keeps the newest 100 checkpoints. (`#87`) @slev-agent @SiriLee

### Bug Fixes

- **Rewind and the pre-write backup no longer leave redundant state.** A rewind takes the target message's own row and no longer looks forward to a later message; a path tracked later falls back to its pre-touch state. The pre-write backup runs only for a file that is not recorded yet, so editing a tracked file no longer creates an extra copy with no consumer (#85). (`#87`) @slev-agent @SiriLee

### Improvements

- **Rewind results are more explicit.** A target with no file checkpoint is reported; every skipped path (over the cap, symlink/hard link, repointed parent, no recorded row) is listed with its reason. (`#87`) @slev-agent @SiriLee

### Chores

- **Upgrade and restore behavior changed.** Old snapshots are no longer read or migrated; file-rewind history for old sessions is unavailable, and the old data is removed with the rest of the session directory by the existing cleanup, with no separate migration. An old settings document carrying `dedup` or `maxAnchorGroups` still loads, but the fields are ignored. Restore no longer offers rollback, resume or undo: each file is replaced atomically, but the pass is not a cross-file transaction, and rerunning the same rewind converges after a crash. (`#87`) @slev-agent @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.21.2...v0.22.0

## [0.21.2] - 2026-11-07

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported

### Bug Fixes

- **The rewind action's row takeover no longer replaces the identity of a wrapper renderer owned by another plugin.** It decorates only the default-priority shipped row; a wrapper can still delegate to the shipped row and carry the rewind action. The issue surfaced with dsh-baton-host: replacing its wrapper identity made the delegation recurse, freezing the page and exhausting the renderer process; that no longer happens. A forwarded row without the message-source child seat degrades to empty instead of throwing. (#83) @FUFUTPR

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.21.1...v0.21.2

## [0.21.1] - 2026-11-07

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported

### Bug Fixes

- **A restore now stays inside the location it recorded.** The location is fixed when the file is captured — a directory that is already gone pins where it would have resolved (nearest surviving ancestor plus the missing segments), so a directory later swapped for a symlink cannot pass as that location — and both planning and the apply pass require the final component to still be one regular file (a symlink, hard link, FIFO or device is skipped and reported). A filesystem backend that cannot name a path on the host, such as a remote one, is no longer captured, so a rewind cannot delete a same-named host file. Tracked as GHSA-67px-g83w-4rv3. (#79) @SiriLee @ADCDS

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.21.0...v0.21.1

## [0.21.0] - 2026-11-05

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported

### Improvements

- **The rewind action on a sent message now sits beside Copy by construction.** The ↶ is an ordinary React child of the official actions row — a sibling of Copy, mounted, hidden and unmounted with it — so the plugin no longer needs a DOM scan, observer or per-change re-query to mount or maintain it; the rest of the UI pays nothing, and position, size and hover behavior are unchanged. This addresses the mount-point problem raised in #75. (#77) @SiriLee @MWGE22629

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.20.0...v0.21.0

## [0.20.0] - 2026-11-04

> DSH `>=0.2.2-rc.1 <0.3.0-0` supported.

This release summarizes the main changes since `v0.19.1`.

### Bug Fixes

- **Image restore on DSH 0.2.2.** Rewinding an image-bearing message reads the complete image reference the host verifies and uploads the image as it enters the composer, so the reference check no longer drops it. @SiriLee
- **Withdrawing an unread steering message now restores its own images to the composer.** Only the text came back before, so re-sending silently dropped the pictures; the existing image-restore path is reused. (#68) @slev-agent @SiriLee
- **An interrupted rewind no longer loses its recovery record on Windows.** Snapshot refs are written POSIX-separated, so journal, dedup-link and prune ref checks no longer fail on backslashes. (#70) @slev-agent @SiriLee
- **Rewind reads now use exact `/api` routes.** On the 0.2.2 line the generic Connection RPC channel cannot mount its route from a plugin scope, so the impact preview and candidate queries fell back to the SPA fallback (HTTP 405); this release uses `/api/dsh-rewind/preview` and `/api/dsh-rewind/candidates` and no longer depends on that channel. (#74) @slev-agent @SiriLee

### Improvements

- **The plugin page now shows a feature preview.** The detail area uses localized SVG images for the core action, keeping the configuration card close. @SiriLee
- **Spanish, French, German, Russian, and Brazilian Portuguese are now available, following the DSH upstream languages.** The existing Japanese copy takes effect naturally with no extra language pack. Host command copy, the client popover and settings card, and the plugin card metadata all follow the host language; the additional locales use the English detail image. The translations are AI-generated; corrections from native speakers are welcome. (#63) @SiriLee

### Chores

- **Adapted to the DSH `0.2.2` line (currently `0.2.2-rc.1`).** Minimum Node.js is 24.9; the declaration covers `>=0.2.2-rc.1 <0.3.0-0` only, so `0.2.1-rc.x` (the previous latest line) and `0.2.2-alpha.*` are skipped whole by the startup check — stay on `0.19.2` if you are on an older line. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.19.1...v0.20.0

## [0.20.0-alpha.4] - 2026-11-03

> DSH `>=0.2.2-alpha.2 <0.3.0-0` supported. Internal alpha.

### Bug Fixes

- **On DSH `0.2.2-alpha.3`, the rewind impact preview and candidate list work again.** That release's generic Connection RPC channel cannot mount its route from a plugin scope, so the two read-only queries fell through to the SPA fallback with HTTP 405; this release uses two exact routes, `/api/dsh-rewind/preview` and `/api/dsh-rewind/candidates`, and the reads no longer depend on that channel. (#74) @slev-agent @SiriLee

### Chores

- **The verification target moves to DSH `0.2.2-alpha.3`.** It sits inside the declared range, so the compatibility declaration is unchanged. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.20.0-alpha.3...v0.20.0-alpha.4

## [0.20.0-alpha.3] - 2026-11-03

> DSH `>=0.2.2-alpha.2 <0.3.0-0` supported. Internal alpha.

### Bug Fixes

- **An interrupted rewind no longer loses its recovery record on Windows.** Snapshot refs are written POSIX-separated, so journal, dedup-link and prune ref checks no longer fail on backslashes. (#70) @slev-agent @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.20.0-alpha.2...v0.20.0-alpha.3

## [0.20.0-alpha.2] - 2026-11-02

> DSH `>=0.2.2-alpha.2 <0.3.0-0` supported. Internal alpha.

### Bug Fixes

- **Withdrawing an unread steering message now restores its own images to the composer.** Only the text came back before, so re-sending silently dropped the pictures; the existing image-restore path is reused. (#68) @slev-agent @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.20.0-alpha.1...v0.20.0-alpha.2

## [0.20.0-alpha.1] - 2026-10-28

> DSH `>=0.2.2-alpha.2 <0.3.0-0` supported. Internal alpha.

### Bug Fixes

- **Image restore on DSH 0.2.2.** Rewinding an image-bearing message reads the complete image reference the host verifies and uploads the image as it enters the composer, so the reference check no longer drops it. @SiriLee

### Improvements

- **The plugin page now shows a feature preview.** The detail area uses localized SVG images for the core action, keeping the configuration card close. @SiriLee
- **Spanish, French, German, Russian, and Brazilian Portuguese are now available, following the DSH upstream languages.** The existing Japanese copy takes effect naturally with no extra language pack. Host command copy, the client popover and settings card, and the plugin card metadata all follow the host language; the additional locales use the English detail image. The translations are AI-generated; corrections from native speakers are welcome. (#63) @SiriLee

### Chores

- **Adapt to DSH `0.2.2-alpha.2`.** Minimum Node.js is now 24.9; 0.19.1 keeps supporting the 0.2.1 line. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.19.1...v0.20.0-alpha.1

## [0.19.1] - 2026-10-26

> DSH `>=0.2.1-rc.1 <0.3.0-0` supported.

### New Features

- **Japanese is now available.** Host command copy, the client popover and settings card, and the plugin card metadata all follow the host language; only two languages were available before. DSH does not ship Japanese itself — install a Japanese language pack (e.g. `@fang2hou/dsh-locale-ja`) to select it. (#61) @2001Y @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.19.0...v0.19.1

## [0.19.0] - 2026-10-24

> DSH `>=0.2.1-rc.1 <0.3.0-0` supported

### Improvements

- **Rewind hiding no longer depends on the DOM.** Withdrawn nodes are marked `visibility: 'hidden'` before the Chat snapshot computes `order`, so they never enter `order`, are never mounted, and the per-row `style.display` hiding path is gone; the transcript, grouping and the loaded turn navigation therefore stay consistent. Refreshes are incremental: the withdrawn spans are recomputed only when a command node changes; while they hold, only the changed nodes and the affected Turn-process summaries are re-derived, and a full rebuild happens only when the spans change — a long session is no longer re-scanned on every step. The nodes stay in the snapshot, so the composer refill is unaffected. The right-hand rail is still fed by the host's `turnOutline`, so a fully withdrawn Turn shows as an unloaded mark. (#58) @SiriLee

### Chores

- **The public client hiding contract is removed (a breaking change).** `dsh-rewind-plugin/client` no longer exports `hiddenSeqsOf` / `targetSeqOfArgs` / `HiddenChat`, and withdrawn nodes no longer carry `data-dsh-rewind-hidden`; if a third-party plugin or script relied on those entry points, there is no replacement from this version on. The new hiding mechanism is a private seam and promises nothing to third parties. (#59) @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.18.1...v0.19.0

## [0.18.1] - 2026-10-24

> DSH `>=0.2.1-rc.1 <0.3.0-0` supported.

### Improvements

- **The rewind popover now matches the host's turn-usage panel.** It takes that panel's box and type scale, stays anchored through page scroll and window resize (flipping above when the bottom does not fit), drops the lone cancel footer on the mode step so only the target preview remains, renames the file mode to "Rewind conversation and files", and keeps each hint to one line. @SiriLee
- **The rewind buttons' hint now matches the adjacent copy action.** Both ↶ buttons render through the host Tooltip (side bottom) instead of a native `title`, and the hover fill only applies on hover-capable devices. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.18.0...v0.18.1

## [0.18.0] - 2026-10-21

> DSH `>=0.2.1-rc.1 <0.3.0-0` supported

### New Features

- **Rewind reads now go over Connection RPC.** The mode popover's impact preview and the `/rewind` candidate list no longer use the command channel, no longer append `command/run` / `command/done` to the session log, and no longer wait on chat nodes; the execution command and its results are unchanged. The problem was reported in #55. (#56) @SiriLee

### Improvements

- **The mode popover's material now matches the host overlay.** It uses the documented `--dsw-specific-menu` and `--dsw-menu-backdrop-filter`, isolates its surface, and takes the elevation stroke and shadow instead of a neutral border. #55 reported the material's mismatch with the official spec. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.17.1...v0.18.0

## [0.17.1] - 2026-10-19

> DSH `>=0.2.1-rc.1 <0.3.0-0` supported.

### Improvements

- **Typing and sidebar animations no longer trigger a whole-transcript rescan.** The rewind bridge used to watch all of `document.body`, so every composer keystroke and every sidebar animation rescanned the transcript (two passes over `chat.order` plus a document-wide `querySelectorAll`); it now memoises per snapshot, skips the seat pass when nothing is hidden, and only wakes for structure outside the composer and plugin panels. The hiding and restore results are unchanged. (#54) @Shiro-umi @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.17.0...v0.17.1

## [0.17.0] - 2026-10-18

> DSH `>=0.2.1-rc.1 <0.3.0-0` supported.

### New Features

- **File snapshot backups can be turned off.** New `fileCheckpointingEnabled` (default on). When off, no new before-write/boundary snapshots are recorded; file restore covers existing records only. Conversation rewind and auto-cleanup are unaffected. Users who do not need file rewind can avoid the extra copies and read/write overhead. (#53) @SiriLee

### Chores

- **The verification target moves to DSH `0.2.1-rc.2`.** It sits inside the declared range, so the compatibility declaration is unchanged. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.16.0...v0.17.0

## [0.16.0] - 2026-10-17

> DSH `>=0.2.1-rc.1 <0.3.0-0` supported.

This release summarizes the main changes since `v0.15.3`.

### New Features

- **The snapshot bounds and the sweep cadence now come from plugin config.** Three fields land: `maxFileBytes` (per-file backup cap, `0` disables it), `maxAnchorGroups` (anchor groups kept per session, validated `>= 1`) and `autoSweepIntervalMs` (automatic-cleanup cadence, one day by default), all at their previous defaults; the cap used to need an env var, the group bound was not reachable at all, and the cadence was hardcoded to 24 h. None of the three appears on the configuration card, and a config edit takes effect when the plugin reloads. @SiriLee

### Bug Fixes

- **The snapshot base is read from the Session's current directory.** From DSH `0.2.1`, a relative path resolves against the Session's *current* directory (the `working-directory` service, changeable mid-session through the `working_directory` tool); this release reads the capture base from it, so writes after a mid-session directory change are captured and restored correctly — the immutable `header.cwd` was used before. @SiriLee
- **A rewind no longer fails over a single file when the files are in fact restored.** Only `resolve` was guarded in the observation sync, so a throwing `fs.stat` escaped `executeRewind` — a rewind whose files were already restored reported an error and dropped its summary. It is now best-effort per file. @SiriLee
- **Unloading the plugin no longer leaves hidden rows behind.** Hiding withdrawn rows is this plugin's own mutation of host rows, and nothing reverted it once the bridge unmounted, so a live disable left the transcript truncated until a page reload; the unmount cleanup now restores them, tracking the elements in an iterable strong set and pruning detached rows on every refresh. @SiriLee
- **No file-history boundary pass while a rewind is in flight.** The marker is appended through a synchronous dispatch, so the pass could read the files `both` mode was still writing and record a torn or pre-restore state; it now stands down for a session with a rewind in flight, and the next real boundary re-derives it. @SiriLee
- **A refused checkpoint commit no longer leaks the staged copy.** A failed commit (a store written by a newer build, or an IO failure) left the staged bytes on disk with no owner, so every later write-class call in that session leaked one more copy; the capture is now discarded on failure, with the error still loud. @SiriLee
- **A released fs instance is no longer held across a provider reload.** The captured reference is cleared when its injection scope disposes, so a later rewind cannot hand a released instance to the observation sync. @SiriLee

### Chores

- **Adapted to the DSH `0.2.1` line.** The snapshot base depends on the working-directory service that only `0.2.1` provides, so the declaration covers `>=0.2.1-rc.1 <0.3.0-0` only: DSH `0.2.0-rc.x` (the current npm `latest`) and the `0.2.1` alphas are skipped whole by the startup check — if you are still on `0.2.0-rc.x`, stay on `0.15.3`. @SiriLee
- **Two environment variables are retired (a migration is needed).** `DSH_REWIND_MAX_FILE_BYTES` and `DSH_REWIND_SNAPSHOT_DIR` no longer apply — move their values into the `maxFileBytes` / `snapshotDir` config fields; the store root and the cap are now decided by config alone, with `$DSH_HOME` still feeding the default through `dshHome`. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.15.3...v0.16.0

## [0.16.0-beta.1] - 2026-10-17

> DSH `>=0.2.1-rc.1 <0.3.0-0` supported. Public beta.

### Chores

- **The compatibility floor rises to DSH `0.2.1-rc.1`.** The declaration no longer covers alphas; the startup check refuses alpha.4 / alpha.5. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.16.0-alpha.2...v0.16.0-beta.1

## [0.16.0-alpha.2] - 2026-10-16

> DSH `>=0.2.1-alpha.2 <0.3.0-0` supported. Internal alpha.

### New Features

- **The snapshot bounds and the sweep cadence now come from plugin config.** Three fields land: `maxFileBytes` (per-file backup cap, `0` disables it), `maxAnchorGroups` (anchor groups kept per session, validated `>= 1`) and `autoSweepIntervalMs` (automatic-cleanup cadence, one day by default), all at their previous defaults; the cap used to need an env var, the group bound was not reachable at all, and the cadence was hardcoded to 24 h. None of the three appears on the configuration card, and a config edit takes effect when the plugin reloads. @SiriLee

### Bug Fixes

- **A rewind no longer fails over a single file when the files are in fact restored.** Only `resolve` was guarded in the observation sync, so a throwing `fs.stat` escaped `executeRewind` — a rewind whose files were already restored reported an error and dropped its summary. It is now best-effort per file. @SiriLee
- **Unloading the plugin no longer leaves hidden rows behind.** Hiding withdrawn rows is this plugin's own mutation of host rows, and nothing reverted it once the bridge unmounted, so a live disable left the transcript truncated until a page reload; the unmount cleanup now restores them, tracking the elements in an iterable strong set and pruning detached rows on every refresh. @SiriLee
- **No file-history boundary pass while a rewind is in flight.** The marker is appended through a synchronous dispatch, so the pass could read the files `both` mode was still writing and record a torn or pre-restore state; it now stands down for a session with a rewind in flight, and the next real boundary re-derives it. @SiriLee
- **A refused checkpoint commit no longer leaks the staged copy.** A failed commit (a store written by a newer build, or an IO failure) left the staged bytes on disk with no owner, so every later write-class call in that session leaked one more copy; the capture is now discarded on failure, with the error still loud. @SiriLee
- **A released fs instance is no longer held across a provider reload.** The captured reference is cleared when its injection scope disposes, so a later rewind cannot hand a released instance to the observation sync. @SiriLee

### Chores

- **Two environment variables are retired (a migration is needed).** `DSH_REWIND_MAX_FILE_BYTES` and `DSH_REWIND_SNAPSHOT_DIR` no longer apply — move their values into the `maxFileBytes` / `snapshotDir` config fields; the store root and the cap are now decided by config alone, with `$DSH_HOME` still feeding the default through `dshHome`. @SiriLee
- **`engines.dsh` now shares the peers' bound.** The declaration gains an upper bound and reads `>=0.2.1-alpha.2 <0.3.0-0`, so the marketplace and the startup check read the same range. @SiriLee
- **The verification target moves to DSH `0.2.1-alpha.4`.** It sits inside the declared range, so the compatibility declaration is unchanged. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.16.0-alpha.1...v0.16.0-alpha.2

## [0.16.0-alpha.1] - 2026-10-09

> DSH `>=0.2.1-alpha.2` supported. Internal alpha.

### Bug Fixes

- **The snapshot base is read from the Session's current directory.** From DSH `0.2.1-alpha.2`, a relative path resolves against the Session's *current* directory (the new `working-directory` service, changeable mid-session through the `working_directory` tool); this release reads the capture base from it, so writes after a mid-session directory change are captured and restored correctly — the immutable `header.cwd` was used before. @SiriLee

### Chores

- **Adapted to DSH `0.2.1-alpha.2` (a line change).** This release supports that line only: the declared floor rises to the alpha that provides the `working-directory` service. DSH `0.2.0-rc.x` (the current `latest`) is skipped whole by the startup check — stay on `0.15.3`. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.15.3...v0.16.0-alpha.1

## [0.15.3] - 2026-10-09

> DSH `>=0.2.0-rc.1` supported.

### Chores

- **The plugin no longer contains a `fetch(` call.** Restored images are read through the session face's `readAttachment`, with the same behavior; a static capability scan no longer reads it as `network` (a false positive confirmed in liuwenji007/dsh-trust-check#9). @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.15.2...v0.15.3

## [0.15.2] - 2026-10-08

> DSH `>=0.2.0-rc.1` supported

### Bug Fixes

- A command name owned by another plugin no longer fails the whole plugin: only that name is unavailable, while the rewind button, picker and file snapshots keep working. The client now drives the internal `rewind-plugin` engine channel instead of depending on the `/rewind` name. The problem was first reported in #49. @SiriLee
- After a rewind, a fully withdrawn Turn that produced no output (no assistant reply or tool call) now hides its summary row (e.g. "Stopped") with it. The problem was first reported in #48. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.15.1...v0.15.2

## [0.15.1] - 2026-10-03

> DSH `>=0.2.0-rc.1` supported.

### Chores

- **The verification target moves to DSH `0.2.1-alpha.1`.** It sits inside the declared range, so the compatibility declaration is unchanged. @SiriLee
- **A leaner npm package.** Repository-only `docs/`, `CONTRIBUTING.md`, and screenshots no longer ship; the installed size drops from about 750 kB to 381 kB. Runtime behavior is unchanged. @SiriLee

**Full Changelog**: https://github.com/SiriLee/dsh-rewind/compare/v0.15.0...v0.15.1
