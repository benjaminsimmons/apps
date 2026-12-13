# Card: per-user settings in the user's hidden Drive app data

**File:** `src/shared/userSettings.ts`
**Tests:** `tests/shared-userSettings.test.ts`
**Depends on:** `src/shared/driveStore.ts`

## Purpose
Keeps each user's private settings, first of all their Gemini key, in one JSON file in their Google Drive
app data folder: hidden from their visible Drive, readable only by this app, and the same on every device
they sign in on. Built from the ready-made `user-settings.js` in Ben's "App sync handover" (#262 (Multi-user
sync through Google Drive, and per-user settings)), in TypeScript, with the fetch and the token passed in so
tests never call Google.

## Interface
```ts
import type { FetchLike } from './driveStore.ts'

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

export function settingsStore(fetchFn: FetchLike, getToken: () => Promise<string>, fileName: string): SettingsStore
/** True when Gemini accepts the key (listing one model works). The key goes only in the `x-goog-api-key` header. */
export function validateGeminiKey(fetchFn: FetchLike, key: string): Promise<boolean>
```

## Rules
- **find**: `get()` first lists the app data folder with one request to `DRIVE_FILES + '?q=' + encodeURIComponent("name='" + fileName + "' and trashed=false") + '&spaces=appDataFolder&fields=files(id)&pageSize=1'`, with the header `Authorization: 'Bearer ' + token`. What it finds (the id, or that there is none) is kept, so later calls do not list again.
- **get**: with no file, `get()` gives `{}`. Otherwise it downloads `DRIVE_FILES + '/' + id + '?alt=media'` and gives the parsed object; text that is not JSON, or JSON that is not a plain object (null, an array, a number), gives `{}`.
- **save-merge**: `save(patch, now)` reads the current settings, then writes `{ ...current, ...patch }` with every key whose value in `patch` is `null` removed, plus `version: 1` and `updatedAt: now.toISOString()`. Keys it does not know are kept. It returns what it wrote.
- **save-update**: when the file exists, `save` sends `PATCH` to `DRIVE_UPLOAD + '/' + id + '?uploadType=media'` with `Content-Type: application/json` and the JSON as the body.
- **save-create**: when there is no file, `save` sends `POST` to `DRIVE_UPLOAD + '?uploadType=multipart&fields=id'`, a `multipart/related` body whose metadata is `{ name: fileName, parents: ['appDataFolder'], mimeType: 'application/json' }`, and keeps the new id from the reply.
- **errors**: a reply that is not `ok` throws `new Error('Drive ' + status)`; the body is not put in the message.
- **validate**: `validateGeminiKey(fetchFn, key)` sends `GET` to `GEMINI_MODELS` with only the header `x-goog-api-key: key` (never the key in the address) and gives `reply.ok`; a fetch that throws gives `false`.

## Shape
The whole file, exactly:
```ts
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
```

## Out of scope
The key dialog with three tries (the apps' Settings pages already take the key), the sync config, and the
outbox sync itself.
