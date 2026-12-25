export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** The value trimmed and cut to `max` characters when it is a string, otherwise `''`. */
export function textOf(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/** The array between the first `[` and the last `]` of the reply, or null. */
export function arrayIn(reply: string): unknown[] | null {
  const start = reply.indexOf('[')
  const end = reply.lastIndexOf(']')
  if (start === -1 || end <= start) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(reply.slice(start, end + 1))
  } catch {
    return null
  }
  return Array.isArray(parsed) ? (parsed as unknown[]) : null
}
