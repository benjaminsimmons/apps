/** The Google Drive calls sharing needs, and the clear names of an app's files there. */
import { oldName } from './oldNames.ts'
import { DRIVE_FILES, ownFiles, type FetchLike } from './driveStore.ts'
import { isObject, listOf } from './jsonParts.ts'
import type { TextStore } from './storage.ts'

export const DRIVE_ABOUT = 'https://www.googleapis.com/drive/v3/about'

const CLEAR_NAMES: Record<string, string> = {
  'planner.json': 'planner', 'planner-claude.json': 'planner-claude', 'planner-qwen.json': 'planner-qwen', 'planner-gemini.json': 'planner-gemini', 'trip.json': 'trip-planner', 'menu.json': 'menu-planner', 'exercise.json': 'exercise-planner', 'retirement.json': 'retirement-planner', 'budget.json': 'budget-planner',
}

/** The Drive file name for an app's file: `menu.json` for `a@b.com` is `a@b.com-menu-planner.json`. Other names are unchanged. */
export function clearName(email: string, file: string): string {
  // Planner's files of finished work, one for each task.
  if (email !== '' && file.startsWith('planner-finished-work-')) return email + '-' + file
  const app = CLEAR_NAMES[file]
  return app === undefined || email === '' ? file : email + '-' + app + '.json'
}

/** The Drive calls sharing needs. */
export interface SharingDrive {
  myEmail(): Promise<string>
  ownFileId(name: string): Promise<string | null>
  share(fileId: string, email: string, message: string): Promise<void>
  unshare(fileId: string, email: string): Promise<void>
  readById(fileId: string): Promise<string | null>
  owner(fileId: string): Promise<string>
  /** Renames the person's own file called `from` to `to`; false when there is no such file. */
  rename(from: string, to: string): Promise<boolean>
}

export function sharingDrive(fetchFn: FetchLike, getToken: () => Promise<string>): SharingDrive {
  async function send(url: string, method = 'GET', body?: string) {
    const headers: Record<string, string> = { Authorization: 'Bearer ' + (await getToken()) }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    return fetchFn(url, { method, headers, body })
  }
  async function json(url: string): Promise<Record<string, unknown>> {
    const res = await send(url)
    if (!res.ok) throw new Error('Google Drive error ' + res.status)
    const value = await res.json()
    return isObject(value) ? value : {}
  }
  async function ownFileId(name: string): Promise<string | null> {
    const found = await json(ownFiles(name))
    const first = listOf(found.files)[0]
    return first !== undefined && typeof first.id === 'string' ? first.id : null
  }
  return {
    async myEmail() {
      const about = await json(DRIVE_ABOUT + '?fields=user(emailAddress)')
      const user = isObject(about.user) ? about.user : {}
      return typeof user.emailAddress === 'string' ? user.emailAddress : ''
    },
    ownFileId,
    async share(fileId, email, message) {
      const url = DRIVE_FILES + '/' + fileId + '/permissions?sendNotificationEmail=true&emailMessage=' + encodeURIComponent(message)
      const res = await send(url, 'POST', JSON.stringify({ type: 'user', role: 'reader', emailAddress: email }))
      if (!res.ok) throw new Error('Google Drive error ' + res.status)
    },
    async unshare(fileId, email) {
      const found = await json(DRIVE_FILES + '/' + fileId + '/permissions?fields=permissions(id,emailAddress)')
      for (const p of listOf(found.permissions)) {
        if (typeof p.id !== 'string' || typeof p.emailAddress !== 'string') continue
        if (p.emailAddress.toLowerCase() !== email.toLowerCase()) continue
        const res = await send(DRIVE_FILES + '/' + fileId + '/permissions/' + p.id, 'DELETE')
        if (!res.ok) throw new Error('Google Drive error ' + res.status)
      }
    },
    async readById(fileId) {
      const res = await send(DRIVE_FILES + '/' + fileId + '?alt=media')
      if (res.status === 404) return null
      if (!res.ok) throw new Error('Google Drive error ' + res.status)
      return res.text()
    },
    async owner(fileId) {
      const found = await json(DRIVE_FILES + '/' + fileId + '?fields=owners(emailAddress)')
      const first = listOf(found.owners)[0]
      return first !== undefined && typeof first.emailAddress === 'string' ? first.emailAddress : ''
    },
    async rename(from, to) {
      const id = await ownFileId(from)
      if (id === null) return false
      const res = await send(DRIVE_FILES + '/' + id, 'PATCH', JSON.stringify({ name: to }))
      if (!res.ok) throw new Error('Google Drive error ' + res.status)
      return true
    },
  }
}

/** Gives an app's Drive files their clear names, renaming a file saved under the old name the first time it is read. */
export function clearNameStore(store: TextStore, drive: SharingDrive, prefix: string, signedIn: () => string = () => ''): TextStore {
  let me: Promise<string> | null = null
  let sign = ''
  // A failed lookup is not kept: with no internet when the app opens, it is asked again once there is.
  // `signedIn` gives the sign-in now in use: another tab may have signed in to another account, so a new one is asked again.
  const email = () => {
    const now = signedIn()
    if (now !== sign) { me = null; sign = now }
    return (me ??= drive.myEmail().catch((e: unknown) => { me = null; throw e }))
  }
  return {
    kind: store.kind,
    label: store.label,
    owner: email,
    async read(name) {
      const clear = clearName(await email(), name)
      const text = await store.read(clear)
      if (text !== null || clear === name) return text
      const old = oldName(name)
      const renamed = (await drive.rename(prefix + name, prefix + clear))
        || (old !== null && (await drive.rename(prefix + clearName(await email(), old), prefix + clear)))
      return renamed ? store.read(clear) : null
    },
    async write(name, text) {
      await store.write(clearName(await email(), name), text)
    },
  }
}
