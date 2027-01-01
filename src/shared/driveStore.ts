import type { TextStore } from './storage.ts'
import { inTurn } from './turns.ts'

export interface FetchReply {
  ok: boolean
  status: number
  json(): Promise<unknown>
  text(): Promise<string>
}
export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string; cache?: RequestCache },
) => Promise<FetchReply>

export const DRIVE_FILES = 'https://www.googleapis.com/drive/v3/files'
export const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'

/** Lists the person's own files of one name. Drive allows two of a name, so every page takes the one changed last. */
export function ownFiles(name: string, orderBy: 'modifiedTime desc' | 'createdTime' = 'modifiedTime desc'): string {
  const query = encodeURIComponent(`name='${name}' and 'me' in owners and trashed=false`)
  return DRIVE_FILES + `?q=${query}&orderBy=${encodeURIComponent(orderBy)}&fields=files(id)`
}

export const MADE_TWICE = 'Another device made this file in Google Drive at the same moment.'

export function driveStore(fetchFn: FetchLike, getToken: () => Promise<string>): TextStore {
  async function send(url: string, method = 'GET', body?: string, type = 'application/json'): Promise<FetchReply> {
    const headers: Record<string, string> = { Authorization: `Bearer ${await getToken()}` }
    if (body !== undefined) headers['Content-Type'] = type
    const res = await fetchFn(url, { method, headers, body })
    if (!res.ok) throw new Error(`Google Drive error ${res.status}`)
    return res
  }
  const idsAt = async (url: string): Promise<string[]> => ((await (await send(url)).json()) as { files: { id: string }[] }).files.map((f) => f.id)

  /** Makes the file with its text in one go, so a page closed half way never leaves an empty one. When another device made
   * one first, this one goes to the bin and the save fails, so it is tried again on that one. */
  async function make(name: string, text: string): Promise<void> {
    const edge = 'apps' + Date.now() + Math.random().toString(36).slice(2)
    const body = `--${edge}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, mimeType: 'application/json' })}\r\n`
      + `--${edge}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${edge}--`
    const made = await send(DRIVE_UPLOAD + '?uploadType=multipart&fields=id', 'POST', body, 'multipart/related; boundary=' + edge)
    const { id } = (await made.json()) as { id: string }
    // The file is saved: a look that fails changes nothing.
    const all = await idsAt(ownFiles(name, 'createdTime')).catch((): string[] => [])
    if (all.length < 2 || all[0] === id) return
    await send(DRIVE_FILES + `/${id}`, 'PATCH', JSON.stringify({ trashed: true }))
    throw new Error(MADE_TWICE)
  }

  return {
    kind: 'drive',
    label: 'Google Drive',
    async read(name) {
      const ids = await idsAt(ownFiles(name))
      if (ids.length === 0) return null
      // An empty file holds nothing to read: an older version could leave one when its page closed half way.
      const text = await (await send(DRIVE_FILES + `/${ids[0]}?alt=media`)).text()
      return text === '' ? null : text
    },
    // Pages open on one device take turns, so the second finds the file the first has just made.
    write: (name, text) => inTurn('drive file ' + name, async () => {
      const ids = await idsAt(ownFiles(name))
      if (ids.length === 0) await make(name, text)
      else await send(DRIVE_UPLOAD + `/${ids[0]}?uploadType=media`, 'PATCH', text)
    }),
  }
}
