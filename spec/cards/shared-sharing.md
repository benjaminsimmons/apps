# shared sharing.ts

**File:** `src/shared/sharing.ts`
**Tests:** `tests/shared-sharing.test.ts`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/storage.ts`

## Purpose
Shares an app with another person through Google Drive, merged automatically (#282 (Apps: share an app with
another person through Google Drive, merged automatically)). Each person's own data file (for example
`menu.json`) is their shared file. Sharing it gives the other person Viewer access through Drive's own sharing,
so Drive itself stops them changing it, and Drive emails them a link that opens the app's Accept page. Accepting
opens Google's file picker on that one file: with the narrow Drive access the apps use, a file is readable by
the other person's app only once they pick it, and it then stays readable however often it changes. Accepting
also shares the accepting person's own file back, so the first person gets the same email and picks once too.
After that each app merges the other person's file into its own on every load.

In Drive each app's file has a clear name saying whose it is and which app, for example
`simmoweb@gmail.com-menu-planner.json` (the test version adds `test-` in front), so the other person can tell
what they are picking. `clearNameStore` gives the apps that name without them knowing: they still ask for
`menu.json`, and a file saved under that old name is renamed, keeping its data, the first time it is read.

`sharing.json`, in the person's own Drive beside their data, records who they share each app's file with and
whose files they have picked, so all their devices know without picking again.

## Interface
```ts
import { DRIVE_FILES, type FetchLike } from './driveStore.ts'
import type { TextStore } from './storage.ts'

export const SHARING_FILE = 'sharing.json'
export const DRIVE_ABOUT = 'https://www.googleapis.com/drive/v3/about'
export const NOTHING_TO_SHARE = 'There is nothing to share yet. Add something first, then share it.'
export const NOT_PICKED = 'The shared file was not chosen, so nothing has changed. Press Accept to try again.'
/** How many checks in a row must find a partner's file gone before sharing with them is ended. */
export const GONE_AFTER = 2
export const NOT_AN_EMAIL = 'Type the other person\'s Google address, for example name@gmail.com.'

/** Someone whose copy of an app's file this person picked, so their changes merge in. */
export interface Partner { email: string; file: string; fileId: string }
/** Someone this person shared an app's file with. */
export interface Sharee { email: string; file: string }
/** `ended`: the addresses that stopped sharing with this person, so the app ended sharing with them too; left out when there are none. */
export interface Sharing { partners: Partner[]; sharedWith: Sharee[]; ended?: string[] }

export function emptySharing(): Sharing
export function parseSharing(text: string | null): Sharing
export function addPartner(sharing: Sharing, partner: Partner): Sharing
export function addSharee(sharing: Sharing, sharee: Sharee): Sharing
export function removePerson(sharing: Sharing, email: string, file: string): Sharing
export function endPerson(sharing: Sharing, email: string, file: string): Sharing
export function dismissEnded(sharing: Sharing, email: string): Sharing
export function inviteLink(base: string, app: string, fileId: string, from: string): string
export function inviteMessage(from: string, appName: string, link: string): string
/** The Drive file name for an app's file: `menu.json` for `a@b.com` is `a@b.com-menu-planner.json`. Other names are unchanged. */
export function clearName(email: string, file: string): string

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
export function sharingDrive(fetchFn: FetchLike, getToken: () => Promise<string>): SharingDrive

/** Gives an app's Drive files their clear names, renaming a file saved under the old name the first time it is read. */
export function clearNameStore(store: TextStore, drive: SharingDrive, prefix: string): TextStore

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
}

export interface SharingApi {
  load(): Promise<Sharing>
  share(email: string): Promise<Sharing>
  accept(fileId: string): Promise<Sharing>
  stop(email: string): Promise<Sharing>
  /** Forgets the note that this person stopped sharing. */
  dismiss(email: string): Promise<Sharing>
  /** The text of each picked partner's copy of this app's file that can still be read. */
  others(): Promise<string[]>
}
export function sharingApi(deps: SharingDeps): SharingApi
```

## Rules
- **empty**: `emptySharing()` is `{ partners: [], sharedWith: [] }`.
- **parse**: `parseSharing(null)`, and text that is not JSON or not an object, give `emptySharing()`. Otherwise it keeps only the `partners` entries whose `email`, `file` and `fileId` are all strings, and the `sharedWith` entries whose `email` and `file` are strings, dropping anything else in them; a missing or non-array list is empty. `ended` keeps only its string entries, and is left out when none are left.
- **add-partner**: `addPartner` drops any partner with the same `email` (ignoring case) and `file`, then adds the new one at the end. `addSharee` does the same for `sharedWith`. Both also drop that address from `ended` (ignoring case), so sharing again clears the note. Neither changes the sharing it is given.
- **remove**: `removePerson` drops both the partner and the sharee with that `email` (ignoring case) and `file`, and keeps every other entry, and `ended` as it was.
- **end**: `endPerson(sharing, email, file)` is `removePerson`, with `email` added at the end of `ended` unless it is there already (ignoring case). `dismissEnded(sharing, email)` drops that address from `ended`, ignoring case, and keeps everything else. An `ended` that becomes empty is left out.
- **invite-link**: `inviteLink('https://x.io/apps/test/', 'menu', 'F1', 'a@b.com')` is `'https://x.io/apps/test/#/menu/accept?file=F1&from=a%40b.com'`: the base, `#/`, the app, `/accept?file=` and the id, then `&from=` and the address, each through `encodeURIComponent`.
- **invite-message**: `inviteMessage('a@b.com', 'Menu planner', link)` is `'a@b.com is sharing their Menu planner with you. Open this link on your phone or computer, press Accept, and choose the file Google shows you: '` followed by the link.
- **clear-name**: `clearName('a@b.com', f)` for `planner.json`, `planner-claude.json`, `trip.json`, `menu.json` and `exercise.json` is `'a@b.com-planner.json'`, `'a@b.com-planner-claude.json'`, `'a@b.com-trip-planner.json'`, `'a@b.com-menu-planner.json'` and `'a@b.com-exercise-planner.json'`. `planner-claude.json` is Claude's own copy of the Planner file (#361 (Planner: merge Claude's own copy of the file, in a folder or in Drive)). Any other name, such as `menu.unreadable.json` or `sharing.json`, is returned unchanged, and so is every name when `email` is empty.
- **drive-auth**: every `sharingDrive` request has the header `Authorization` set to `'Bearer '` and the token from `getToken()`. A reply with `ok` false rejects with `Error('Google Drive error ' + status)`, except where a rule below says otherwise.
- **drive-me**: `myEmail()` GETs `DRIVE_ABOUT + '?fields=user(emailAddress)'` and resolves to `user.emailAddress`.
- **drive-own**: `ownFileId(name)` GETs `DRIVE_FILES + '?q=' + encodeURIComponent("name='" + name + "' and 'me' in owners and trashed=false") + '&fields=files(id)'`, the same search as `driveStore`, and resolves to the first file's id, or null when there is none.
- **drive-share**: `share(id, email, message)` POSTs to `DRIVE_FILES + '/' + id + '/permissions?sendNotificationEmail=true&emailMessage=' + encodeURIComponent(message)` with the header `Content-Type` `'application/json'` and the body `JSON.stringify({ type: 'user', role: 'reader', emailAddress: email })`. Role `reader` is Drive's Viewer: the other person cannot change the file.
- **drive-unshare**: `unshare(id, email)` GETs `DRIVE_FILES + '/' + id + '/permissions?fields=permissions(id,emailAddress)'`, then sends a DELETE to `DRIVE_FILES + '/' + id + '/permissions/' + permission id` for each permission whose `emailAddress` matches `email` ignoring case. None matching is not an error.
- **drive-read**: `readById(id)` GETs `DRIVE_FILES + '/' + id + '?alt=media'` and resolves to the text; a 404 resolves to null, because the owner stopped sharing or binned the file. A 403 rejects like any other failed reply: Drive also answers 403 for too many requests, so it does not show that sharing stopped.
- **drive-owner**: `owner(id)` GETs `DRIVE_FILES + '/' + id + '?fields=owners(emailAddress)'` and resolves to the first owner's `emailAddress`.
- **drive-rename**: `rename(from, to)` finds the own file called `from` as in **drive-own**; when there is none it resolves to false. Otherwise it sends a PATCH to `DRIVE_FILES + '/' + id` with the header `Content-Type` `'application/json'` and the body `JSON.stringify({ name: to })`, and resolves to true.
- **clear-store**: `clearNameStore(store, drive, prefix)` has the same `kind` and `label` as `store`. The address comes from `drive.myEmail()`, asked once. `read(name)` reads `clearName(email, name)`; when that gives null and the clear name differs from `name`, it calls `drive.rename(prefix + name, prefix + clearName(email, name))` and, when that resolves to true, reads the clear name again; otherwise it resolves to null. `write(name, text)` writes to `clearName(email, name)`. `store` is the Drive store with the edition's prefix already added, so the names it is given have no prefix.
- **api-load**: `load()` is `parseSharing` of `store.read(SHARING_FILE)`. Every change below reads it again just before writing, and writes `JSON.stringify` of the new sharing to `SHARING_FILE`.
- **api-share**: `share(email)` trims the address; when it has no `@` it rejects with `Error(NOT_AN_EMAIL)` and calls nothing. Otherwise it finds the own file with `ownFileId(prefix + clearName(myEmail(), file))`, and when there is none it rejects with `Error(NOTHING_TO_SHARE)`. It shares that file with the address and the message `inviteMessage(myEmail(), appName, inviteLink(base, app, id, myEmail()))`, then adds the sharee `{ email, file }` and resolves to the new sharing.
- **api-accept**: `accept(fileId)` calls `pick(fileId, myEmail())`; when that gives false it rejects with `Error(NOT_PICKED)` and writes nothing. Otherwise it adds the partner `{ email: owner(fileId), file, fileId }`. Then, unless that owner is already in `sharedWith` for this file, it calls `saveOwn()`, shares the own file back with the owner, with the invite message and link as in **api-share**, and adds them as a sharee. It resolves to the new sharing.
- **api-stop**: `stop(email)` takes Viewer access away from that person on the own file (found as in **api-share**), when there is one, with `unshare`, then removes the person with `removePerson` and resolves to the new sharing. Their copy is not touched.
- **api-others**: `others()` loads the sharing, reads each partner whose `file` is this app's file with `readById`, in order, and resolves to the texts that were not null. A read that rejects is skipped and counts for nothing.
- **api-gone**: the api counts, per partner file id, the checks in a row whose read gave null; a read that gives text sets the count back to nothing. When the count reaches `GONE_AFTER` (#308 (Menu planner sharing: end the share on both sides when the other person stops)), that person stopped sharing, so the app ends it on this side too: it takes their Viewer access away from the own file (found as in **api-share**) with `unshare`, then writes `endPerson` of the sharing, and forgets the count. When that fails it keeps the count, so the next check tries again, and `others()` still resolves. The counts live only as long as the api.
- **api-dismiss**: `dismiss(email)` writes `dismissEnded` of the sharing and resolves to it.

## Shape
The whole file, exactly:
```ts
import { DRIVE_FILES, type FetchLike } from './driveStore.ts'
import type { TextStore } from './storage.ts'

export const SHARING_FILE = 'sharing.json'
export const DRIVE_ABOUT = 'https://www.googleapis.com/drive/v3/about'
export const NOTHING_TO_SHARE = 'There is nothing to share yet. Add something first, then share it.'
export const NOT_PICKED = 'The shared file was not chosen, so nothing has changed. Press Accept to try again.'
/** How many checks in a row must find a partner's file gone before sharing with them is ended. */
export const GONE_AFTER = 2
export const NOT_AN_EMAIL = 'Type the other person\'s Google address, for example name@gmail.com.'

/** Someone whose copy of an app's file this person picked, so their changes merge in. */
export interface Partner { email: string; file: string; fileId: string }
/** Someone this person shared an app's file with. */
export interface Sharee { email: string; file: string }
/** `ended`: the addresses that stopped sharing with this person, so the app ended sharing with them too; left out when there are none. */
export interface Sharing { partners: Partner[]; sharedWith: Sharee[]; ended?: string[] }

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
  const sharedWith: Sharee[] = []
  for (const s of listOf(value.sharedWith)) {
    if (typeof s.email === 'string' && typeof s.file === 'string') sharedWith.push({ email: s.email, file: s.file })
  }
  const ended = Array.isArray(value.ended) ? value.ended.filter((e): e is string => typeof e === 'string') : []
  return ended.length > 0 ? { partners, sharedWith, ended } : { partners, sharedWith }
}

function samePerson(a: { email: string; file: string }, email: string, file: string): boolean {
  return a.email.toLowerCase() === email.toLowerCase() && a.file === file
}

export function addPartner(sharing: Sharing, partner: Partner): Sharing {
  const partners = sharing.partners.filter((p) => !samePerson(p, partner.email, partner.file))
  return { partners: [...partners, partner], sharedWith: sharing.sharedWith, ...endedWithout(sharing, partner.email) }
}

export function addSharee(sharing: Sharing, sharee: Sharee): Sharing {
  const sharedWith = sharing.sharedWith.filter((s) => !samePerson(s, sharee.email, sharee.file))
  return { partners: sharing.partners, sharedWith: [...sharedWith, sharee], ...endedWithout(sharing, sharee.email) }
}

/** `ended` without `email` (none dropped when `email` is ''), as a spread: empty means no `ended` at all. */
function endedWithout(sharing: Sharing, email: string): Pick<Sharing, 'ended'> {
  const ended = (sharing.ended ?? []).filter((e) => e.toLowerCase() !== email.toLowerCase())
  return ended.length > 0 ? { ended } : {}
}

export function removePerson(sharing: Sharing, email: string, file: string): Sharing {
  return {
    partners: sharing.partners.filter((p) => !samePerson(p, email, file)),
    sharedWith: sharing.sharedWith.filter((s) => !samePerson(s, email, file)),
    ...endedWithout(sharing, ''),
  }
}

export function endPerson(sharing: Sharing, email: string, file: string): Sharing {
  const removed = removePerson(sharing, email, file)
  const ended = sharing.ended ?? []
  const known = ended.some((e) => e.toLowerCase() === email.toLowerCase())
  return { partners: removed.partners, sharedWith: removed.sharedWith, ended: known ? ended : [...ended, email] }
}

export function dismissEnded(sharing: Sharing, email: string): Sharing {
  return { partners: sharing.partners, sharedWith: sharing.sharedWith, ...endedWithout(sharing, email) }
}

export function inviteLink(base: string, app: string, fileId: string, from: string): string {
  return base + '#/' + app + '/accept?file=' + encodeURIComponent(fileId) + '&from=' + encodeURIComponent(from)
}

export function inviteMessage(from: string, appName: string, link: string): string {
  return from + ' is sharing their ' + appName + ' with you. Open this link on your phone or computer, press Accept, and choose the file Google shows you: ' + link
}

const CLEAR_NAMES: Record<string, string> = {
  'planner.json': 'planner', 'planner-claude.json': 'planner-claude', 'trip.json': 'trip-planner', 'menu.json': 'menu-planner', 'exercise.json': 'exercise-planner',
}

/** The Drive file name for an app's file: `menu.json` for `a@b.com` is `a@b.com-menu-planner.json`. Other names are unchanged. */
export function clearName(email: string, file: string): string {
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
  const email = () => (me ??= drive.myEmail())
  return {
    kind: store.kind,
    label: store.label,
    async read(name) {
      const clear = clearName(await email(), name)
      const text = await store.read(clear)
      if (text !== null || clear === name) return text
      return (await drive.rename(prefix + name, prefix + clear)) ? store.read(clear) : null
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
}

export interface SharingApi {
  load(): Promise<Sharing>
  share(email: string): Promise<Sharing>
  accept(fileId: string): Promise<Sharing>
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
  async function change(edit: (sharing: Sharing) => Sharing): Promise<Sharing> {
    const next = edit(await load())
    await store.write(SHARING_FILE, JSON.stringify(next))
    return next
  }
  const ownId = (me: string) => drive.ownFileId(deps.prefix + clearName(me, file))
  /** Checks in a row that found each partner's file gone, by file id. */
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
    load,
    async share(email) {
      const address = email.trim()
      if (!address.includes('@')) throw new Error(NOT_AN_EMAIL)
      const me = await drive.myEmail()
      if (!(await shareOwn(address, me))) throw new Error(NOTHING_TO_SHARE)
      return change((s) => addSharee(s, { email: address, file }))
    },
    async accept(fileId) {
      const me = await drive.myEmail()
      if (!(await deps.pick(fileId, me))) throw new Error(NOT_PICKED)
      const owner = await drive.owner(fileId)
      const before = await load()
      const sharedBack = before.sharedWith.some((s) => samePerson(s, owner, file))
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
      return change((s) => dismissEnded(s, email))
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
        const missed = (misses.get(p.fileId) ?? 0) + 1
        misses.set(p.fileId, missed)
        if (missed < GONE_AFTER) continue
        try {
          await endWith(p.email)
          misses.delete(p.fileId)
        } catch {
          // Kept counted, so the next check tries again.
        }
      }
      return texts
    },
  }
}
```

## Out of scope
Opening Google's file picker (`src/shared/picker.ts`), the buttons and pages (`src/shared/SharePanel.tsx`), and
merging the other person's data into the app's own (`mergeShared` in `src/shared/persist.ts`). Approving or
rejecting someone else's changes, and sharing by emailed file, are later backlog items.
