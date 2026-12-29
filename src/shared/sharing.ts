/** Sharing one app with other people through Google Drive. Each person gets a file of their own, holding only what they
 * were given, and picks it once in Google's picker. */
import type { Choice } from './shareParts.ts'
import { parseDecide, partName } from './sharePartFile.ts'
import { newTerms, type Terms } from './shareTerms.ts'
import { clearName, type SharingDrive } from './sharingDrive.ts'
import { addPartner, addSharee, dismissEnded, editTerms, endPerson, parseSharing, removePerson, samePerson, sharingOf, type Sharee, type Sharing } from './sharingList.ts'
import type { TextStore } from './storage.ts'
import { inTurn } from './turns.ts'

export const SHARING_FILE = 'sharing.json'
export const NOTHING_CHOSEN = 'Tick at least one thing to share with them.'
export const NOT_PICKED = 'The shared file was not chosen, so nothing has changed. Press Accept to try again.'
/** How long a partner's file must go on being gone, on every check, before sharing with them is ended: just under the minute between checks. */
export const GONE_AFTER_MS = 50_000
export const wrongOwner = (owner: string, from: string): string => 'That file belongs to ' + (owner === '' ? 'someone Google did not name' : owner) + ', not ' + from + ' as the link says, so nothing has been shared. Ask them to share it again.'
export const NOT_AN_EMAIL = 'Type the other person\'s Google address, for example name@gmail.com.'

export function inviteLink(base: string, app: string, fileId: string, from: string): string {
  return base + '#/' + app + '/accept?file=' + encodeURIComponent(fileId) + '&from=' + encodeURIComponent(from)
}

export function inviteMessage(from: string, appName: string, link: string): string {
  return from + ' is sharing their ' + appName + ' with you. Open this link on your phone or computer, press Accept, and choose the file Google shows you: ' + link
}

export interface SharingDeps {
  drive: SharingDrive
  /** The person's own Drive, with the edition's name prefix, where `sharing.json` and each person's file are kept. */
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
  /** The time in milliseconds; the device's clock when not given. */
  now?: () => number
}

/** What one other person's file says, and the file they were last sent; null when none. */
export interface Copy { email: string; text: string; mine: string | null }
/** The file for someone on these terms; `last` is the one they were last sent, null when none. */
export type TextFor = (terms: Terms, last: string | null) => string

/** One app's sharing: what it gives back is about that app only. */
export interface SharingApi {
  load(): Promise<Sharing>
  /** Shares with someone new, who is emailed, or changes what someone already gets. */
  share(email: string, choice: Choice, decide: boolean, textFor: TextFor): Promise<Sharing>
  /** `from` is the address the link names, or ''; a file that belongs to someone else is refused. `reply` gives the terms
   * to share back on, from their file's text and what was agreed before. */
  accept(fileId: string, from: string, reply: (text: string, before: Sharee | null) => Terms, textFor: TextFor): Promise<Sharing>
  /** Changes the terms agreed with one person. */
  edit(email: string, change: (terms: Terms) => Terms): Promise<Sharing>
  /** Saves the file one person gets, on the terms kept now, when it has changed. Gives its text, or null when they get no such file. */
  publish(email: string, textFor: TextFor): Promise<string | null>
  stop(email: string): Promise<Sharing>
  /** Forgets the note that this person stopped sharing. */
  dismiss(email: string): Promise<Sharing>
  /** Reads each picked partner's file for this app that can still be read, and who is shared with now. */
  check(): Promise<{ sharing: Sharing; copies: Copy[] }>
}

export function sharingApi(deps: SharingDeps): SharingApi {
  const { drive, store, file } = deps
  let mine: Promise<string> | null = null
  // A failed lookup is not kept, so it is asked again once there is internet.
  const myEmail = () => (mine ??= drive.myEmail().catch((e: unknown) => { mine = null; throw e }))
  const load = async (): Promise<Sharing> => parseSharing(await store.read(SHARING_FILE))
  // Every app keeps its shares in this one file, so another open page's change is waited for.
  function change(edit: (sharing: Sharing) => Sharing): Promise<Sharing> {
    return inTurn('sharing ' + deps.prefix, async () => {
      const next = edit(await load())
      await store.write(SHARING_FILE, JSON.stringify(next))
      return sharingOf(next, file)
    })
  }
  const wholeName = async () => clearName(await myEmail(), file)
  const nameFor = async (email: string) => partName(await wholeName(), email)
  const find = (sharing: Sharing, email: string): Sharee | null => sharing.sharedWith.find((s) => samePerson(s, email, file)) ?? null

  async function unshare(name: string, email: string): Promise<void> {
    const id = await drive.ownFileId(deps.prefix + name)
    if (id !== null) await drive.unshare(id, email)
  }
  /** Closes everything of mine this person could read. */
  async function close(email: string, before: Sharee | null): Promise<void> {
    if (before?.terms === undefined) await unshare(await wholeName(), email)
    await unshare(await nameFor(email), email)
  }
  async function invite(email: string, text: string): Promise<void> {
    const name = await nameFor(email)
    await store.write(name, text)
    const id = await drive.ownFileId(deps.prefix + name)
    if (id === null) throw new Error('Google Drive did not keep the file for ' + email + '. Try again.')
    const me = await myEmail()
    await drive.share(id, email, inviteMessage(me, deps.appName, inviteLink(deps.base, deps.app, id, me)))
  }

  /** On the terms as they are kept now, so a page that has not caught up cannot give again what was just unticked. */
  const publish = (email: string, textFor: TextFor): Promise<string | null> => inTurn('sharing ' + deps.prefix, async () => {
    const terms = find(await load(), email)?.terms
    if (terms === undefined) return null
    const name = await nameFor(email)
    const last = await store.read(name)
    const text = textFor(terms, last)
    if (text !== last) await store.write(name, text)
    return text
  })

  const now = deps.now ?? (() => Date.now())
  /** When each partner's file was first found gone, by file id; forgotten once it is read again. */
  const misses = new Map<string, number>()
  async function endWith(email: string): Promise<void> {
    await close(email, find(await load(), email))
    await change((s) => endPerson(s, email, file))
  }
  return {
    load: async () => sharingOf(await load(), file),
    async share(email, choice, decide, textFor) {
      const address = email.trim()
      if (!address.includes('@')) throw new Error(NOT_AN_EMAIL)
      const before = find(await load(), address)
      if (before?.terms !== undefined) {
        const next = await change((s) => editTerms(s, address, file, (t) => ({ ...t, choice, decide })))
        await publish(address, textFor)
        return next
      }
      if (!choice.all && choice.keys.length === 0) throw new Error(NOTHING_CHOSEN)
      const terms = newTerms(choice, decide)
      await invite(address, textFor(terms, null))
      if (before !== null) await unshare(await wholeName(), address)
      // An older share starts again: their old file is forgotten, so its going does not end the new share.
      return change((s) => addSharee(before === null ? s : removePerson(s, address, file), { email: address, file, terms }))
    },
    async accept(fileId, from, reply, textFor) {
      if (!(await deps.pick(fileId, await myEmail()))) throw new Error(NOT_PICKED)
      const owner = await drive.owner(fileId)
      if (from !== '' && from.toLowerCase() !== owner.toLowerCase()) throw new Error(wrongOwner(owner, from))
      const text = await drive.readById(fileId)
      if (text === null) throw new Error(NOT_PICKED)
      const sharing = await load()
      const before = find(sharing, owner)
      // Someone already accepted who invites again had stopped, and has lost the way to this person's file.
      const again = sharing.partners.some((p) => samePerson(p, owner, file))
      const partner = { email: owner, file, fileId }
      // Only one of the two decides, or a refusal could be refused in turn: when both asked to, the one who accepts gives way.
      const theyDecide = parseDecide(text)
      const settled = (t: Terms): Terms => ({ ...t, decide: t.decide && !theyDecide })
      if (before?.terms !== undefined && !again) {
        const next = await change((s) => editTerms(addPartner(s, partner), owner, file, settled))
        if (theyDecide && before.terms.decide) await publish(owner, textFor)
        return next
      }
      const terms = settled(before?.terms ?? reply(text, before))
      await invite(owner, textFor(terms, null))
      if (before !== null && before.terms === undefined) await unshare(await wholeName(), owner)
      return change((s) => addSharee(addPartner(s, partner), { email: owner, file, terms }))
    },
    edit: (email, edit) => change((s) => editTerms(s, email, file, edit)),
    publish,
    async stop(email) {
      await close(email, find(await load(), email))
      return change((s) => removePerson(s, email, file))
    },
    dismiss(email) {
      return change((s) => dismissEnded(s, email, file))
    },
    async check() {
      const copies: Copy[] = []
      const sharing = await load()
      for (const p of sharing.partners) {
        if (p.file !== file) continue
        let text: string | null
        try {
          text = await drive.readById(p.fileId)
        } catch {
          continue
        }
        if (text !== null) {
          misses.delete(p.fileId)
          copies.push({ email: p.email, text, mine: find(sharing, p.email)?.terms === undefined ? null : await store.read(await nameFor(p.email)) })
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
      return { sharing: sharingOf(await load(), file), copies }
    },
  }
}
