export const MAX_LINK = 2000

/** The address of a web page, or null for anything else (never javascript:, file: and the like), so a link can never run code. */
export function webLink(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname !== '' ? url.href : null
  } catch {
    return null
  }
}

/** A typed address in full: a bare one such as example.com, or localhost:3000 (a colon then a port is not a scheme), is taken as https. */
export function fullAddress(text: string): string {
  return /^[a-z][a-z0-9+.-]*:(?!\d+(?:[/?#]|$))/i.test(text) ? text : 'https://' + text
}
