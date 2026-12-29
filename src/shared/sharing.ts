import { oldName } from './oldNames.ts'
import { DRIVE_FILES, type FetchLike } from './driveStore.ts'
import type { TextStore } from './storage.ts'
import { inTurn } from './turns.ts'

export const SHARING_FILE = 'sharing.json'
export const DRIVE_ABOUT = 'https://www.googleapis.com/drive/v3/about'
export const NOTHING_TO_SHARE = 'There is nothing to share yet. Add something first, then share it.'
export const NOT_PICKED = 'The shared file was not chosen, so nothing has changed. Press Accept to try again.'
/** How long a partner's file must go on being gone, on every check, before sharing with them is ended: just under the minute between checks. */
export const GONE_AFTER_MS = 50_000
export const wrongOwner = (owner: string, from: string): string => 'That file belongs to ' + (owner === '' ? 'someone Google did not name' : owner) + ', not ' + from + ' as the link says, so nothing has been shared. Ask them to share it again.'
export const NOT_AN_EMAIL = 'Type the other person\'s Google address, for example name@gmail.com.'

/** Someone whose copy of an app's file this person picked, so their changes merge in. */
export interface Partner { email: string; file: string; fileId: string }
/** Someone this person shared an app's file with. */
export interface Sharee { email: string; file: string }
/** `ended`: who stopped sharing which app's file with this person, so the app ended sharing with them too; left out when there are none. */
export interface Sharing { partners: Partner[]; sharedWith: Sharee[]; ended?: Sharee[] }

export function emptySharing(): Sharing {
  return { partners: [], sharedWith: [] }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function listOf(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isObject) : []
}

export function parseSharing(text: string | null): Sharing {
  if (text === null) return emptySharing()
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return emptySharing()
  }
  if (!isObject(value)) return emptySharing()
  const partners: Partner[] = []
  for (const p of listOf(value.partners)) {
    if (typeof p.email === 'string' && typeof p.file === 'string' && typeof p.fileId === 'string') {
      partners.push({ email: p.email, file: p.file, fileId: p.fileId })
    }
  }
  const sharees = (list: unknown): Sharee[] => listOf(list).flatMap((s) => (typeof s.email === 'string' && typeof s.file === 'string' ? [{ email: s.email, file: s.file }] : []))
  const sharedWith = sharees(value.sharedWith)
  // Menu planner was the first app shared, and noted only the address.
  const early = Array.isArray(value.ended) ? value.ended.filter((e): e is string => typeof e === 'string') : []
  const ended = [...early.map((email) => ({ email, file: 'menu.json' })), ...sharees(value.ended)]
  return ended.length > 0 ? { partners, sharedWith, ended } : { partners, sharedWith }
}

function samePerson(a: { email: string; file: string }, email: string, file: string): boolean {
  return a.email.toLowerCase() === email.toLowerCase() && a.file === file
}

export function addPartner(sharing: Sharing, partner: Partner): Sharing {
  const partners = sharing.partners.filter((p) => !samePerson(p, partner.email, partner.file))
  return { partners: [...partners, partner], sharedWith: sharing.sharedWith, ...endedWithout(sharing, partner.email, partner.file) }
}

export function addSharee(sharing: Sharing, sharee: Sharee): Sharing {
  const sharedWith = sharing.sharedWith.filter((s) => !samePerson(s, sharee.email, sharee.file))
  return { partners: sharing.partners, sharedWith: [...sharedWith, sharee], ...endedWithout(sharing, sharee.email, sharee.file) }
}

/** `ended` without this person for this file, as a spread: empty means no `ended` at all. */
function endedWithout(sharing: Sharing, email: string, file: string): Pick<Sharing, 'ended'> {
  const ended = (sharing.ended ?? []).filter((e) => !samePerson(e, email, file))
  return ended.length > 0 ? { ended } : {}
}

export function removePerson(sharing: Sharing, email: string, file: string): Sharing {
  return {
    partners: sharing.partners.filter((p) => !samePerson(p, email, file)),
    sharedWith: sharing.sharedWith.filter((s) => !samePerson(s, email, file)),
    ...(sharing.ended === undefined ? {} : { ended: sharing.ended }),
  }
}

export function endPerson(sharing: Sharing, email: string, file: string): Sharing {
  const removed = removePerson(sharing, email, file)
  const ended = sharing.ended ?? []
  const known = ended.some((e) => samePerson(e, email, file))
  return { partners: removed.partners, sharedWith: removed.sharedWith, ended: known ? ended : [...ended, { email, file }] }
}

export function dismissEnded(sharing: Sharing, email: string, file: string): Sharing {
  return { partners: sharing.partners, sharedWith: sharing.sharedWith, ...endedWithout(sharing, email, file) }
}

/** Only what is about one app's file, for that app's own page: sharing.json lists every app's. */
export function sharingOf(sharing: Sharing, file: string): Sharing {
  const mine = (s: { file: string }) => s.file === file
  const ended = (sharing.ended ?? []).filter(mine)
  return { partners: sharing.partners.filter(mine), sharedWith: sharing.sharedWith.filter(mine), ...(ended.length > 0 ? { ended } : {}) }
}

export function inviteLink(base: string, app: string, fileId: string, from: string): string {
  return base + '#/' + app + '/accept?file=' + encodeURIComponent(fileId) + '&from=' + encodeURIComponent(from)
}

export function inviteMessage(from: string, appName: string, link: string): string {
  return from + ' is sharing their ' + appName + ' with you. Open this link on your phone or computer, press Accept, and choose the file Google shows you: ' + link
}

const CLEAR_NAMES: Record<string, string> = {
  'planner.json': 'planner', 'planner-claude.json': 'planner-claude', 'trip.json': 'trip-planner', 'menu.json': 'menu-planner', 'exercise.json': 'exercise-planner', 'retirement.json': 'retirement-planner', 'budget.json': 'budget-planner',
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
    const q = encodeURIComponent("name='" + name + "' and 'me' in owners and trashed=false")
    const found = await json(DRIVE_FILES + '?q=' + q + '&fields=files(id)')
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
export function clearNameStore(store: TextStore, drive: SharingDrive, prefix: string): TextStore {
  let me: Promise<string> | null = null
  // A failed lookup is not kept: with no internet when the app opens, it is asked again once there is.
  const email = () => (me ??= drive.myEmail().catch((e: unknown) => { me = null; throw e }))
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

export interface SharingDeps {
  drive: SharingDrive
  /** The person's own Drive, with the edition's name prefix, where `sharing.json` is kept. */
  store: TextStore
  /** The app's file name without the prefix, for example `menu.json`. */
  file: string
  /** The prefix the test version puts before Drive file names: `test-`, or empty. */
  prefix: string
  /** The app's address after `#/`, for example `menu`, and its name, for example `Menu planner`. */
  app: string
  appName: string
  /** The page address before the `#`, for the invite link. */
  base: string
  /** Opens Google's file picker on one file, as `email`; true when that file was picked. */
  pick(fileId: string, email: string): Promise<boolean>
  /** Saves the app's data once, so its file exists before it is shared back. */
  saveOwn(): Promise<void>
  /** The time in milliseconds; the device's clock when not given. */
  now?: () => number
}

/** One app's sharing: what it gives back is about that app only. */
export interface SharingApi {
  load(): Promise<Sharing>
  share(email: string): Promise<Sharing>
  /** `from` is the address the link names, or ''; a file that belongs to someone else is refused. */
  accept(fileId: string, from: string): Promise<Sharing>
  stop(email: string): Promise<Sharing>
  /** Forgets the note that this person stopped sharing. */
  dismiss(email: string): Promise<Sharing>
  /** The text of each picked partner's copy of this app's file that can still be read. */
  others(): Promise<string[]>
}

export function sharingApi(deps: SharingDeps): SharingApi {
  const { drive, store, file } = deps
  async function load(): Promise<Sharing> {
    return parseSharing(await store.read(SHARING_FILE))
  }
  // Every app keeps its shares in this one file, so another open page's change is waited for.
  function change(edit: (sharing: Sharing) => Sharing): Promise<Sharing> {
    return inTurn('sharing ' + deps.prefix, async () => {
      const next = edit(await load())
      await store.write(SHARING_FILE, JSON.stringify(next))
      return sharingOf(next, file)
    })
  }
  const ownId = (me: string) => drive.ownFileId(deps.prefix + clearName(me, file))
  const now = deps.now ?? (() => Date.now())
  /** When each partner's file was first found gone, by file id; forgotten once it is read again. */
  const misses = new Map<string, number>()
  async function endWith(email: string): Promise<void> {
    const id = await ownId(await drive.myEmail())
    if (id !== null) await drive.unshare(id, email)
    await change((s) => endPerson(s, email, file))
  }
  async function shareOwn(email: string, me: string): Promise<boolean> {
    const id = await ownId(me)
    if (id === null) return false
    await drive.share(id, email, inviteMessage(me, deps.appName, inviteLink(deps.base, deps.app, id, me)))
    return true
  }
  return {
    load: async () => sharingOf(await load(), file),
    async share(email) {
      const address = email.trim()
      if (!address.includes('@')) throw new Error(NOT_AN_EMAIL)
      const me = await drive.myEmail()
      if (!(await shareOwn(address, me))) throw new Error(NOTHING_TO_SHARE)
      return change((s) => addSharee(s, { email: address, file }))
    },
    async accept(fileId, from) {
      const me = await drive.myEmail()
      if (!(await deps.pick(fileId, me))) throw new Error(NOT_PICKED)
      const owner = await drive.owner(fileId)
      if (from !== '' && from.toLowerCase() !== owner.toLowerCase()) throw new Error(wrongOwner(owner, from))
      const before = await load()
      // Someone already accepted who invites again had stopped, and has lost the way to this person's file.
      const again = before.partners.some((p) => samePerson(p, owner, file))
      const sharedBack = !again && before.sharedWith.some((s) => samePerson(s, owner, file))
      let shared = false
      if (!sharedBack) {
        await deps.saveOwn()
        shared = await shareOwn(owner, me)
      }
      return change((s) => {
        const withPartner = addPartner(s, { email: owner, file, fileId })
        return shared ? addSharee(withPartner, { email: owner, file }) : withPartner
      })
    },
    async stop(email) {
      const id = await ownId(await drive.myEmail())
      if (id !== null) await drive.unshare(id, email)
      return change((s) => removePerson(s, email, file))
    },
    dismiss(email) {
      return change((s) => dismissEnded(s, email, file))
    },
    async others() {
      const texts: string[] = []
      for (const p of (await load()).partners) {
        if (p.file !== file) continue
        let text: string | null
        try {
          text = await drive.readById(p.fileId)
        } catch {
          continue
        }
        if (text !== null) {
          misses.delete(p.fileId)
          texts.push(text)
          continue
        }
        const first = misses.get(p.fileId)
        if (first === undefined) misses.set(p.fileId, now())
        if (first === undefined || now() - first < GONE_AFTER_MS) continue
        try {
          await endWith(p.email)
          misses.delete(p.fileId)
        } catch {
          // Its time is kept, so the next check tries again.
        }
      }
      return texts
    },
  }
}
