/** `rewind` namespace dictionaries for the client plugin. */

/** English dictionary — the canonical key set (the harness fallback language). */
export const en = {
  'command.rewindLabel': 'Rewind',
  'command.undoLabel': 'Undo',
  'command.description': 'Rewind the conversation and/or files to a previous point',
  'command.undoDescription': 'Alias of /rewind',
  'button.title': 'Rewind',
  'button.aria': 'Rewind to this message',
  'button.retract.aria': 'Rewind to this pending message',
  'popover.title': 'Rewind to this message',
  'popover.noText': '(no text)',
  'popover.chat': 'Rewind conversation only',
  'popover.chat.hint': 'Context only; workspace untouched',
  'popover.both': 'Rewind conversation and files',
  'popover.both.hint': 'Context and restore workspace files',
  'popover.checking': 'Checking for file changes…',
  'popover.noChanges': 'No restorable file changes',
  'popover.backupDisabled': 'Snapshots off; the restore may be incomplete',
  'popover.impact.loading': 'Fetching impact list…',
  'popover.impact.failed': 'Could not fetch the impact list: {message}',
  'popover.impact.none': 'No tracked file changes after the target; nothing to restore.',
  'popover.impact.restore': 'Restore {path}',
  'popover.impact.delete': 'Delete {path}',
  'popover.confirm': 'Confirm rewind',
  'error.head-changed': 'The conversation changed; review the target again.',
  'error.turn-running': 'A turn is still running; stop it and try again.',
  'error.commit-in-flight': 'A rewind is already running for this conversation.',
  'error.internal': 'The rewind could not be completed.',
  'files.unavailable': 'File restore is unavailable.',
  'files.unavailable.checkpointing-disabled': 'File snapshots are off, so there is no checkpoint for that message.',
  'files.unavailable.store-unsupported': 'The snapshot store could not be opened safely.',
  'popover.back': 'Back',
  'popover.retract.title': 'Rewind to this pending message',
  'popover.retract.target': 'Pending · {preview}',
  'popover.retract.hint': 'Retracts this pending message and the ones after it, without interrupting the run',
  'popover.cancel': 'Cancel',
  'backup.title': 'Snapshot backups',
  'backup.on': 'When on, file snapshots are created automatically for file restore.',
  'backup.off': 'When off, no file snapshots are created; file changes made while off cannot be restored.',
  'cleanup.auto': 'Auto cleanup',
  'cleanup.auto.on': 'When enabled, session snapshots idle past the cutoff are cleaned automatically.',
  'cleanup.auto.off': 'When off, snapshots are not cleaned automatically.',
  'cleanup.maxAge': 'Idle time (days)',
  'cleanup.maxAge.hint': 'Snapshot backups of sessions idle longer than this many days are cleaned.',
  'cleanup.invalid': 'Enter a positive integer, or leave blank to use the default',
  'cleanup.overridden': 'Overridden',
  'cleanup.reset': 'Reset to default',
  'cleanup.save': 'Save',
  'cleanup.saving': 'Saving…',
  'cleanup.saveFailed': 'The deployment did not accept these values; they were left for you to correct',
  'cleanup.readonly': 'This deployment stores settings read-only',
  'cleanup.unavailable': 'This plugin is not loaded, so it cannot be configured right now',
} satisfies Record<string, string>

/** The rewind namespace key union. */
export type RewindKey = keyof typeof en

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** The in-place rewind controls' copy. */
    rewind: RewindKey
  }
}

/** The plugin ships English copy for every host profile. */
export const CLIENT_DICTS = { en }
