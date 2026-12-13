import { DRIVE_FILES, DRIVE_UPLOAD, type FetchLike } from './driveStore.ts'

/** The Drive scope for the hidden app data folder. Not a restricted scope. */
export const APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata'
export const GEMINI_MODELS = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1'

/** The settings object. Keys this app does not know are kept, because other apps may share the file. */
export type Settings = Record<string, unknown>

export interface SettingsStore {
  /** The saved settings, or `{}` when there are none yet or the file is not a JSON object. */
  get(): Promise<Settings>
  /** Merges `patch` into the saved settings and writes them back. A key whose value is `null` is removed. */
  save(patch: Settings, now: Date): Promise<Settings>
}

function isPlainObject(value: unknown): value is Settings {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function settingsStore(fetchFn: FetchLike, getToken: () => Promise<string>, fileName: string): SettingsStore {
  let fileId: string | null = null
  let looked = false

  async function call(url: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}) {
    const token = await getToken()
    const reply = await fetchFn(url, { ...init, headers: { Authorization: 'Bearer ' + token, ...(init.headers ?? {}) } })
    if (!reply.ok) throw new Error('Drive ' + reply.status)
    return reply
  }

  async function findId(): Promise<string | null> {
    if (looked) return fileId
    const q = encodeURIComponent("name='" + fileName + "' and trashed=false")
    const reply = await call(DRIVE_FILES + '?q=' + q + '&spaces=appDataFolder&fields=files(id)&pageSize=1')
    const listed: unknown = await reply.json()
    const files = isPlainObject(listed) && Array.isArray(listed.files) ? listed.files : []
    const first: unknown = files[0]
    fileId = isPlainObject(first) && typeof first.id === 'string' ? first.id : null
    looked = true
    return fileId
  }

  async function get(): Promise<Settings> {
    const id = await findId()
    if (id === null) return {}
    const reply = await call(DRIVE_FILES + '/' + id + '?alt=media')
    try {
      const parsed: unknown = JSON.parse(await reply.text())
      return isPlainObject(parsed) ? parsed : {}
    } catch {
      return {}
    }
  }

  async function save(patch: Settings, now: Date): Promise<Settings> {
    const next: Settings = { ...(await get()), ...patch }
    for (const key of Object.keys(patch)) {
      if (patch[key] === null) delete next[key]
    }
    next.version = 1
    next.updatedAt = now.toISOString()
    const body = JSON.stringify(next)
    const id = await findId()
    if (id !== null) {
      await call(DRIVE_UPLOAD + '/' + id + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body })
    } else {
      const boundary = 'settings' + now.getTime()
      const metadata = { name: fileName, parents: ['appDataFolder'], mimeType: 'application/json' }
      const multipart =
        '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(metadata) + '\r\n' +
        '--' + boundary + '\r\nContent-Type: application/json\r\n\r\n' + body + '\r\n--' + boundary + '--'
      const reply = await call(DRIVE_UPLOAD + '?uploadType=multipart&fields=id', {
        method: 'POST',
        headers: { 'Content-Type': 'multipart/related; boundary=' + boundary },
        body: multipart,
      })
      const created: unknown = await reply.json()
      fileId = isPlainObject(created) && typeof created.id === 'string' ? created.id : null
    }
    return next
  }

  return { get, save }
}

/** True when Gemini accepts the key (listing one model works). The key goes only in the `x-goog-api-key` header. */
export async function validateGeminiKey(fetchFn: FetchLike, key: string): Promise<boolean> {
  try {
    const reply = await fetchFn(GEMINI_MODELS, { method: 'GET', headers: { 'x-goog-api-key': key } })
    return reply.ok
  } catch {
    return false
  }
}
