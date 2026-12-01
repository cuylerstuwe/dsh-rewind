# Snapshot cleanup

With snapshot backups enabled, the plugin records a **file checkpoint for each user message**, so a rewind can
restore the files a turn changed. Checkpoints live per session: one dense
manifest per message under `checkpoints/`, shared content versions under
`versions/`, and a `meta.json` marker. Together they are the session's
**snapshots**.

## What it does

**Automatic cleanup** (off by default): the plugin can remember which sessions
you've stopped using, and remove their snapshot directories on the first session
activity after the plugin mounts to keep disk usage down. It never touches your
active session, and it never touches your conversation.

## Settings

The auto-cleanup switch and the idle-day cutoff are this plugin entry's own
configuration. View and edit them on the **Plugins** page, in this plugin's
configuration card:

<img src="../assets/screenshots/plugin-setting.png" alt="Plugin configuration card: snapshot backups and auto cleanup" width="600">

- `autoCleanupEnabled` — whether automatic cleanup runs (default `false`).
- `autoCleanupMaxAgeDays` — how many idle days before a session's snapshots are removed (default `30`). Only positive integers are accepted, so a broken setting can never delete everything.

## When automatic cleanup runs

Automatic cleanup runs only when enabled. Each plugin mount (normally one host
process) performs at most one check: the first session activity (a user message
or a tool call) sweeps the session directories that have been idle past the
cutoff. There is no sweep cadence and no persisted timer: a host restart or a
plugin remount checks again. If automatic cleanup is off at that first check, the
mount does not check again; turn it on and reload or remount the plugin to sweep.
The check runs in the background and never blocks the message or tool call that
triggered it.

## Safety

- Cleanup requires a current-format `meta.json` and a `checkpoints` directory. Only recognized checkpoint, version and temporary filenames are eligible for deletion. Unmarked, newer and mixed-layout directories are left for manual review. The configured snapshot root must be a directory dedicated to this plugin.
- Automatic cleanup never removes your **active** session's snapshots — only
  sessions that have been idle past the cutoff.

## Retention cap (by design)

Separately from cleanup, each session keeps only the newest **100 checkpoints**
(one per user message). Shared versions are retained while any of those
checkpoints references them and deleted once none does, so the on-disk cost
follows the changes that actually happened. If you rewind or compact a lot in one
long session, those 100 slots can be taken up by messages that are no longer
reachable, so you may find you can't rewind as far back as you'd like. (Claude
Code behaves the same way.)
