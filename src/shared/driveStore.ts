import type { TextStore } from './storage.ts'

export interface FetchReply {
  ok: boolean
  status: number
  json(): Promise<unknown>
  text(): Promise<string>
}
export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<FetchReply>

export const DRIVE_FILES = 'https://www.googleapis.com/drive/v3/files'
export const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'

export function driveStore(fetchFn: FetchLike, getToken: () => Promise<string>): TextStore {
  return {
    kind: 'drive',
    label: 'Google Drive',
    async read(name) {
      const token = await getToken()
      const query = encodeURIComponent(`name='${name}' and trashed=false`)
      const res = await fetchFn(DRIVE_FILES + `?q=${query}&fields=files(id)`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error(`Google Drive error ${res.status}`)
      
      const json = await res.json()
      const files = (json as { files?: Array<{ id: string }> }).files ?? []
      if (files.length === 0) return null
      
      const id = files[0].id
      const mediaRes = await fetchFn(DRIVE_FILES + '/' + id + '?alt=media', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!mediaRes.ok) throw new Error(`Google Drive error ${mediaRes.status}`)
      
      return await mediaRes.text()
    },
    async write(name, text) {
      const token = await getToken()
      const query = encodeURIComponent(`name='${name}' and trashed=false`)
      const res = await fetchFn(DRIVE_FILES + `?q=${query}&fields=files(id)`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error(`Google Drive error ${res.status}`)
      
      const json = await res.json()
      const files = (json as { files?: Array<{ id: string }> }).files ?? []
      
      let id: string
      if (files.length > 0) {
        id = files[0].id
        // Update existing file
        const patchRes = await fetchFn(DRIVE_UPLOAD + '/' + id + '?uploadType=media', {
          method: 'PATCH',
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: text
        })
        if (!patchRes.ok) throw new Error(`Google Drive error ${patchRes.status}`)
      } else {
        // Create new file
        const postRes = await fetchFn(DRIVE_FILES, {
          method: 'POST',
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ name, mimeType: 'application/json' })
        })
        if (!postRes.ok) throw new Error(`Google Drive error ${postRes.status}`)
        
        const postJson = await postRes.json()
        id = (postJson as { id?: string }).id ?? ''
        
        // Upload content
        const patchRes = await fetchFn(DRIVE_UPLOAD + '/' + id + '?uploadType=media', {
          method: 'PATCH',
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: text
        })
        if (!patchRes.ok) throw new Error(`Google Drive error ${patchRes.status}`)
      }
    }
  }
}
