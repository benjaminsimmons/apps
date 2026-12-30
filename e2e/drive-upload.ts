import type { Request } from '@playwright/test'

/** The name and text of a file the apps make in Google Drive, both in one request (a multipart upload). */
export function madeFile(request: Request): { name: string; text: string } {
  const [, about, rest] = (request.postData() ?? '').split('\r\n\r\n')
  return { name: (JSON.parse(about.split('\r\n--')[0]) as { name: string }).name, text: rest.slice(0, rest.lastIndexOf('\r\n--')) }
}
