/** Local browser diagnostics. Each namespace requires an explicit opt-in. */
const NS = 'dsh-rewind'
const DEBUG_KEY = 'dsh-rewind.debug'

export type LogLevel = 'error' | 'warn' | 'info' | 'debug'

/**
 * Read the DEBUG switch value (null/'' = off). Never throws: localStorage can
 * be unavailable or throw under certain privacy/teardown windows, and logging
 * must never break the plugin.
 */
function switchValue(): string {
  try {
    return window.localStorage.getItem(DEBUG_KEY) ?? ''
  } catch {
    return ''
  }
}

/**
 * Whether namespace `ns` is selected by `value` (the `debug`-package convention):
 * comma-separated entries, each an exact `dsh-rewind:scope` or a `*`-suffixed
 * prefix; `*` and `dsh-rewind*` select everything.
 */
function matches(value: string, ns: string): boolean {
  for (const entry of value.split(',')) {
    const part = entry.trim()
    if (part === '') continue
    if (part === '*' || part === `${NS}*`) return true
    if (part.endsWith('*')) {
      if (ns.startsWith(part.slice(0, -1))) return true
    } else if (ns === part) {
      return true
    }
  }
  return false
}

/** The tag line every entry starts with, e.g. `[dsh-rewind:refill]`. */
function tag(scope: string): string {
  return `[${NS}:${scope}]`
}

export function log(level: LogLevel, scope: string, message: string, data?: unknown): void {
  if (!matches(switchValue(), `${NS}:${scope}`)) return
  const output = level === 'debug' ? 'info' : level
  console[output](tag(scope), message, data)
}

/** Convenience shorthands (typed so call sites read cleanly). */
export const rewindLog = {
  error: (scope: string, message: string, data?: unknown): void => log('error', scope, message, data),
  warn: (scope: string, message: string, data?: unknown): void => log('warn', scope, message, data),
  info: (scope: string, message: string, data?: unknown): void => log('info', scope, message, data),
  debug: (scope: string, message: string, data?: unknown): void => log('debug', scope, message, data),
} as const
