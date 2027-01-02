export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** The value trimmed and cut to `max` characters when it is a string, otherwise `''`. */
export function textOf(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/** The JSON from the first `open` to the last `close` of the reply, or null, so a code fence or words around it do not matter. */
function jsonBetween(reply: string, open: string, close: string): unknown {
  const start = reply.indexOf(open)
  const end = reply.lastIndexOf(close)
  if (start === -1 || end <= start) return null
  try {
    return JSON.parse(reply.slice(start, end + 1))
  } catch {
    return null
  }
}

/** The array between the first `[` and the last `]` of the reply, or null. */
export function arrayIn(reply: string): unknown[] | null {
  const parsed = jsonBetween(reply, '[', ']')
  return Array.isArray(parsed) ? (parsed as unknown[]) : null
}

/** The object between the first `{` and the last `}` of the reply, or null. */
export function objectIn(reply: string): Record<string, unknown> | null {
  const parsed = jsonBetween(reply, '{', '}')
  return isObject(parsed) ? parsed : null
}
