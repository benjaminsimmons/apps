import type { TextStore } from './storage.ts'
import type { FetchLike } from './driveStore.ts'

/** The apps' own folder in the signed-in person's OneDrive; a file's name follows, then `:/content` to upload. */
export const GRAPH_APP_FOLDER = 'https://graph.microsoft.com/v1.0/me/drive/special/approot:/'

export function oneDriveStore(fetchFn: FetchLike, getToken: () => Promise<string>): TextStore {
  const fail = (status: number) => new Error('OneDrive error ' + String(status))
  return {
    kind: 'onedrive',
    label: 'OneDrive',
    async read(name) {
      const token = await getToken()
      const item = await fetchFn(GRAPH_APP_FOLDER + encodeURIComponent(name), { method: 'GET', headers: { Authorization: 'Bearer ' + token } })
      if (item.status === 404) return null
      if (!item.ok) throw fail(item.status)
      const body = (await item.json()) as Record<string, unknown> | null
      const link = body?.['@microsoft.graph.downloadUrl']
      if (typeof link !== 'string') throw new Error('OneDrive gave no download link')
      // The link is already signed; a browser will not follow OneDrive's redirect with the header.
      const file = await fetchFn(link)
      if (!file.ok) throw fail(file.status)
      return file.text()
    },
    async write(name, text) {
      const token = await getToken()
      const put = await fetchFn(GRAPH_APP_FOLDER + encodeURIComponent(name) + ':/content', {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: text,
      })
      if (!put.ok) throw fail(put.status)
    },
  }
}
