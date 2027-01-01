import { describe, expect, it, vi } from 'vitest'
import { DRIVE_FILES, type FetchLike, type FetchReply } from '../src/shared/driveStore.ts'
import { browserStore, type TextStore } from '../src/shared/storage.ts'
import { NOT_AN_EMAIL, NOT_PICKED, NOTHING_CHOSEN, GONE_AFTER_MS, SHARING_FILE, inviteLink, inviteMessage, sharingApi, wrongOwner } from '../src/shared/sharing.ts'
import { DRIVE_ABOUT, clearName, clearNameStore, sharingDrive, type SharingDrive } from '../src/shared/sharingDrive.ts'
import { addPartner, addSharee, dismissEnded, emptySharing, endPerson, parseSharing, removePerson, sharingOf } from '../src/shared/sharingList.ts'
import { COPY_AGENTS, copyFile } from '../src/planner/agentCopies.ts'
import { newTerms, type Terms } from '../src/shared/shareTerms.ts'

// Made-up people and file ids; no real Google calls.
const ME = 'me@example.com'
const THEM = 'them@example.com'
/** The note that they stopped sharing Menu planner. */
const STOPPED = { email: THEM, file: 'menu.json' }

function reply(status: number, body: unknown): FetchReply {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)),
  }
}

interface Call { url: string; method: string; headers: Record<string, string>; body?: string }

function fakeFetch(answer: (call: Call) => FetchReply): { calls: Call[]; fetchFn: FetchLike } {
  const calls: Call[] = []
  const fetchFn: FetchLike = (url, init) => {
    const call = { url, method: init?.method ?? 'GET', headers: init?.headers ?? {}, body: init?.body }
    calls.push(call)
    return Promise.resolve(answer(call))
  }
  return { calls, fetchFn }
}

function mem(): { m: Map<string, string>; store: TextStore } {
  const m = new Map<string, string>()
  return { m, store: browserStore({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }, '') }
}

describe('sharing records', () => {
  it('empty', () => {
    expect(emptySharing()).toEqual({ partners: [], sharedWith: [] })
  })

  it('parse: nothing readable gives empty sharing', () => {
    expect(parseSharing(null)).toEqual(emptySharing())
    expect(parseSharing('not json')).toEqual(emptySharing())
    expect(parseSharing('[1,2]')).toEqual(emptySharing())
    expect(parseSharing('{"partners":"x"}')).toEqual(emptySharing())
  })

  it('parse: keeps only well-formed entries and their known fields', () => {
    const text = JSON.stringify({
      partners: [{ email: THEM, file: 'menu.json', fileId: 'F1', extra: 1 }, { email: THEM, file: 'menu.json' }, 3],
      sharedWith: [{ email: THEM, file: 'menu.json', x: true }, { email: 5, file: 'menu.json' }],
    })
    expect(parseSharing(text)).toEqual({
      partners: [{ email: THEM, file: 'menu.json', fileId: 'F1' }],
      sharedWith: [{ email: THEM, file: 'menu.json' }],
    })
  })

  it('add-partner: replaces the same person and file, ignoring case, and does not change the original', () => {
    const start = { partners: [{ email: 'Them@Example.com', file: 'menu.json', fileId: 'OLD' }, { email: THEM, file: 'trip.json', fileId: 'T' }], sharedWith: [] }
    const next = addPartner(start, { email: THEM, file: 'menu.json', fileId: 'NEW' })
    expect(next.partners).toEqual([{ email: THEM, file: 'trip.json', fileId: 'T' }, { email: THEM, file: 'menu.json', fileId: 'NEW' }])
    expect(start.partners).toHaveLength(2)
    expect(start.partners[0].fileId).toBe('OLD')
  })

  it('add-sharee: replaces the same person and file', () => {
    const next = addSharee({ partners: [], sharedWith: [{ email: 'THEM@example.com', file: 'menu.json' }] }, { email: THEM, file: 'menu.json' })
    expect(next.sharedWith).toEqual([{ email: THEM, file: 'menu.json' }])
  })

  it('remove: drops the partner and the sharee for that person and file only', () => {
    const start = {
      partners: [{ email: THEM, file: 'menu.json', fileId: 'F' }, { email: THEM, file: 'trip.json', fileId: 'T' }],
      sharedWith: [{ email: 'Them@example.com', file: 'menu.json' }, { email: 'other@example.com', file: 'menu.json' }],
    }
    expect(removePerson(start, THEM, 'menu.json')).toEqual({
      partners: [{ email: THEM, file: 'trip.json', fileId: 'T' }],
      sharedWith: [{ email: 'other@example.com', file: 'menu.json' }],
    })
  })

  it('parse: reads who stopped sharing, an address alone being from Menu planner, and leaves ended out when none are left', () => {
    expect(parseSharing(JSON.stringify({ partners: [], sharedWith: [], ended: [THEM, 3] }))).toEqual({ partners: [], sharedWith: [], ended: [STOPPED] })
    expect(Object.keys(parseSharing(JSON.stringify({ partners: [], sharedWith: [], ended: [3] })))).toEqual(['partners', 'sharedWith'])
  })

  it('end: forgets the person, notes they stopped once, and sharing again or OK clears the note', () => {
    const both = {
      partners: [{ email: THEM, file: 'menu.json', fileId: 'F1' }],
      sharedWith: [{ email: THEM, file: 'menu.json' }],
    }
    const ended = endPerson(both, THEM, 'menu.json')
    expect(ended).toEqual({ partners: [], sharedWith: [], ended: [STOPPED] })
    expect(endPerson(ended, 'THEM@example.com', 'menu.json').ended).toEqual([STOPPED])
    expect(both).toEqual({ partners: [{ email: THEM, file: 'menu.json', fileId: 'F1' }], sharedWith: [{ email: THEM, file: 'menu.json' }] })
    expect(removePerson({ ...ended, sharedWith: [{ email: 'b@example.com', file: 'menu.json' }] }, 'b@example.com', 'menu.json').ended).toEqual([STOPPED])
    expect(Object.keys(addSharee(ended, { email: 'Them@example.com', file: 'menu.json' }))).toEqual(['partners', 'sharedWith'])
    expect(Object.keys(addPartner(ended, { email: THEM, file: 'menu.json', fileId: 'F2' }))).toEqual(['partners', 'sharedWith'])
    expect(addSharee(ended, { email: 'b@example.com', file: 'menu.json' }).ended).toEqual([STOPPED])
    expect(dismissEnded(ended, 'THEM@example.com', 'menu.json')).toEqual({ partners: [], sharedWith: [] })
  })

  it('ended: a person who stops sharing one app is noted for that app only', () => {
    const both = endPerson(endPerson(emptySharing(), THEM, 'menu.json'), THEM, 'trip.json')
    expect(both.ended).toEqual([STOPPED, { email: THEM, file: 'trip.json' }])
    expect(dismissEnded(both, THEM, 'trip.json').ended).toEqual([STOPPED])
    expect(addSharee(both, { email: THEM, file: 'menu.json' }).ended).toEqual([{ email: THEM, file: 'trip.json' }])
    expect(parseSharing(JSON.stringify(both))).toEqual(both)
  })

  it('of: gives only what is about one app', () => {
    const all = { partners: [{ email: THEM, file: 'trip.json', fileId: 'T' }], sharedWith: [{ email: THEM, file: 'menu.json' }, { email: THEM, file: 'trip.json' }], ended: [STOPPED] }
    expect(sharingOf(all, 'trip.json')).toEqual({ partners: all.partners, sharedWith: [all.sharedWith[1]] })
    expect(sharingOf(all, 'menu.json')).toEqual({ partners: [], sharedWith: [all.sharedWith[0]], ended: [STOPPED] })
  })

  it('invite-link', () => {
    expect(inviteLink('https://x.io/apps/test/', 'menu', 'F1', 'a@b.com')).toBe('https://x.io/apps/test/#/menu/accept?file=F1&from=a%40b.com')
  })

  it('invite-message', () => {
    expect(inviteMessage('a@b.com', 'Menu planner', 'LINK')).toBe('a@b.com is sharing their Menu planner with you. Open this link on your phone or computer, press Accept, and choose the file Google shows you: LINK')
  })

  it('clear-name', () => {
    expect(clearName('a@b.com', 'planner.json')).toBe('a@b.com-planner.json')
    expect(clearName('a@b.com', 'planner-claude.json')).toBe('a@b.com-planner-claude.json')
    // Every agent's copy is named like Claude's ("Planner: back up and name every agent's copy like Claude's").
    for (const agent of COPY_AGENTS) expect(clearName('a@b.com', copyFile(agent))).toBe('a@b.com-' + copyFile(agent))
    expect(clearName('a@b.com', 'trip.json')).toBe('a@b.com-trip-planner.json')
    expect(clearName('a@b.com', 'menu.json')).toBe('a@b.com-menu-planner.json')
    expect(clearName('a@b.com', 'exercise.json')).toBe('a@b.com-exercise-planner.json')
    expect(clearName('a@b.com', 'menu.unreadable.json')).toBe('menu.unreadable.json')
    expect(clearName('a@b.com', 'sharing.json')).toBe('sharing.json')
    expect(clearName('', 'menu.json')).toBe('menu.json')
  })
})

it('agent-copy-renamed: an agent\'s copy saved under its old name is renamed the first time it is read, so it stays the same file', async () => {
  const files = new Map([['planner-qwen.json', 'Q']])
  const store = { kind: 'drive' as const, label: 'Drive', read: (n: string) => Promise.resolve(files.get(n) ?? null), write: (n: string, t: string) => { files.set(n, t); return Promise.resolve() } }
  const rename = vi.fn((from: string, to: string) => { const text = files.get(from.slice(5)); if (text === undefined) return Promise.resolve(false); files.delete(from.slice(5)); files.set(to.slice(5), text); return Promise.resolve(true) })
  const drive = { myEmail: () => Promise.resolve(ME), rename } as unknown as SharingDrive
  expect(await clearNameStore(store, drive, 'test-').read('planner-qwen.json')).toBe('Q')
  expect(rename.mock.calls[0]).toEqual(['test-planner-qwen.json', 'test-me@example.com-planner-qwen.json'])
  expect([...files.keys()]).toEqual(['me@example.com-planner-qwen.json'])
})

describe('sharing drive calls', () => {
  const token = () => Promise.resolve('TOKEN')

  it('drive-auth and drive-me', async () => {
    const f = fakeFetch(() => reply(200, { user: { emailAddress: ME } }))
    expect(await sharingDrive(f.fetchFn, token).myEmail()).toBe(ME)
    expect(f.calls[0].url).toBe(DRIVE_ABOUT + '?fields=user(emailAddress)')
    expect(f.calls[0].headers.Authorization).toBe('Bearer TOKEN')
  })

  it('drive-auth: a failed reply rejects with the status', async () => {
    const f = fakeFetch(() => reply(500, {}))
    await expect(sharingDrive(f.fetchFn, token).myEmail()).rejects.toThrow('Google Drive error 500')
  })

  it('drive-own: searches the person\'s own files only', async () => {
    const f = fakeFetch(() => reply(200, { files: [{ id: 'F1' }, { id: 'F2' }] }))
    expect(await sharingDrive(f.fetchFn, token).ownFileId('menu.json')).toBe('F1')
    expect(f.calls[0].url).toBe(DRIVE_FILES + '?q=' + encodeURIComponent("name='menu.json' and 'me' in owners and trashed=false") + '&orderBy=modifiedTime%20desc&fields=files(id)')
    const none = fakeFetch(() => reply(200, { files: [] }))
    expect(await sharingDrive(none.fetchFn, token).ownFileId('menu.json')).toBeNull()
  })

  it('drive-share: Viewer access, with Drive\'s email carrying the message', async () => {
    const f = fakeFetch(() => reply(200, {}))
    await sharingDrive(f.fetchFn, token).share('F1', THEM, 'Hello & welcome')
    expect(f.calls[0].url).toBe(DRIVE_FILES + '/F1/permissions?sendNotificationEmail=true&emailMessage=' + encodeURIComponent('Hello & welcome'))
    expect(f.calls[0].method).toBe('POST')
    expect(f.calls[0].headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(f.calls[0].body ?? '')).toEqual({ type: 'user', role: 'reader', emailAddress: THEM })
  })

  it('drive-unshare: deletes only that person\'s permissions, ignoring case', async () => {
    const f = fakeFetch((c) => c.method === 'GET'
      ? reply(200, { permissions: [{ id: 'P0', emailAddress: ME }, { id: 'P1', emailAddress: 'Them@Example.com' }] })
      : reply(204, ''))
    await sharingDrive(f.fetchFn, token).unshare('F1', THEM)
    expect(f.calls[0].url).toBe(DRIVE_FILES + '/F1/permissions?fields=permissions(id,emailAddress)')
    expect(f.calls.slice(1).map((c) => c.method + ' ' + c.url)).toEqual(['DELETE ' + DRIVE_FILES + '/F1/permissions/P1'])
  })

  it('drive-read: text, or null when access has gone', async () => {
    const ok = fakeFetch(() => reply(200, '{"a":1}'))
    expect(await sharingDrive(ok.fetchFn, token).readById('F1')).toBe('{"a":1}')
    expect(ok.calls[0].url).toBe(DRIVE_FILES + '/F1?alt=media')
    const gone = fakeFetch(() => reply(404, {}))
    expect(await sharingDrive(gone.fetchFn, token).readById('F1')).toBeNull()
    for (const status of [403, 500]) {
      const broken = fakeFetch(() => reply(status, {}))
      await expect(sharingDrive(broken.fetchFn, token).readById('F1')).rejects.toThrow('Google Drive error ' + status)
    }
  })

  it('drive-owner', async () => {
    const f = fakeFetch(() => reply(200, { owners: [{ emailAddress: THEM }] }))
    expect(await sharingDrive(f.fetchFn, token).owner('F1')).toBe(THEM)
    expect(f.calls[0].url).toBe(DRIVE_FILES + '/F1?fields=owners(emailAddress)')
  })

  it('drive-rename: renames the own file, or says there was none', async () => {
    const f = fakeFetch((c) => c.method === 'GET' ? reply(200, { files: [{ id: 'F1' }] }) : reply(200, {}))
    expect(await sharingDrive(f.fetchFn, token).rename('menu.json', 'me@example.com-menu-planner.json')).toBe(true)
    expect(f.calls[1].method).toBe('PATCH')
    expect(f.calls[1].url).toBe(DRIVE_FILES + '/F1')
    expect(JSON.parse(f.calls[1].body ?? '')).toEqual({ name: 'me@example.com-menu-planner.json' })
    const none = fakeFetch(() => reply(200, { files: [] }))
    expect(await sharingDrive(none.fetchFn, token).rename('menu.json', 'x')).toBe(false)
    expect(none.calls).toHaveLength(1)
  })
})

/** A fake of the Drive calls, recording what was done. */
function fakeDrive(own: Record<string, string>, files: Record<string, string> = {}, owners: Record<string, string> = {}) {
  const done: string[] = []
  let emailAsked = 0
  const drive: SharingDrive = {
    myEmail: () => { emailAsked += 1; return Promise.resolve(ME) },
    ownFileId: (name) => Promise.resolve(own[name] ?? null),
    share: (id, email, message) => { done.push(`share ${id} ${email} ${message}`); return Promise.resolve() },
    unshare: (id, email) => { done.push(`unshare ${id} ${email}`); return Promise.resolve() },
    readById: (id) => Promise.resolve(files[id] ?? null),
    owner: (id) => Promise.resolve(owners[id] ?? ''),
    rename: (from, to) => {
      done.push(`rename ${from} ${to}`)
      return Promise.resolve(from in own)
    },
  }
  return { drive, done, emailAsked: () => emailAsked }
}

describe('clear names in Drive', () => {
  it('clear-store: reads and writes the clear name, asking the address once', async () => {
    const s = mem()
    const d = fakeDrive({})
    const store = clearNameStore(s.store, d.drive, 'test-')
    await store.write('menu.json', 'M')
    expect(s.m.get('me@example.com-menu-planner.json')).toBe('M')
    expect(await store.read('menu.json')).toBe('M')
    expect(d.emailAsked()).toBe(1)
    expect(d.done).toEqual([])
  })

  it('clear-store: another account signed in from another tab is asked for, so its files never get this one\'s', async () => {
    const s = mem()
    const d = fakeDrive({})
    let sign = 'first'
    d.drive.myEmail = () => Promise.resolve(sign + '@example.com')
    const store = clearNameStore(s.store, d.drive, '', () => sign)
    expect(await store.owner?.()).toBe('first@example.com')
    sign = 'second'
    expect(await store.owner?.()).toBe('second@example.com')
    await store.write('menu.json', 'M')
    expect([...s.m.keys()]).toEqual(['second@example.com-menu-planner.json'])
  })

  it('clear-store: renames a file saved under the old name, then reads it', async () => {
    const s = mem()
    const d = fakeDrive({ 'test-menu.json': 'OLD' })
    // The rename happens in Drive; the fake store is filled as Drive would show it afterwards.
    d.drive.rename = (from, to) => { d.done.push(`rename ${from} ${to}`); s.m.set('me@example.com-menu-planner.json', 'KEPT'); return Promise.resolve(true) }
    const store = clearNameStore(s.store, d.drive, 'test-')
    expect(await store.read('menu.json')).toBe('KEPT')
    expect(d.done).toEqual(['rename test-menu.json test-me@example.com-menu-planner.json'])
  })

  it('clear-store: a file from before its app was renamed is renamed too, and reads as itself', async () => {
    const s = mem()
    const d = fakeDrive({})
    const [was, now] = ['me@example.com-budget-planner.json', 'me@example.com-retirement-planner.json']
    s.m.set(was, 'KEPT')
    d.drive.rename = (from, to) => {
      d.done.push(`rename ${from} ${to}`)
      if (from !== 'test-' + was) return Promise.resolve(false)
      s.m.set(now, s.m.get(was) ?? '')
      s.m.delete(was)
      return Promise.resolve(true)
    }
    const store = clearNameStore(s.store, d.drive, 'test-')
    expect(await store.read('retirement.json')).toBe('KEPT')
    expect(d.done).toEqual(['rename test-retirement.json test-' + now, 'rename test-' + was + ' test-' + now])
    expect(await store.read('budget.json')).toBeNull()
    expect(await store.read('retirement.json')).toBe('KEPT')
  })

  it('clear-store: no file under either name reads as null', async () => {
    const s = mem()
    const d = fakeDrive({})
    expect(await clearNameStore(s.store, d.drive, '').read('menu.json')).toBeNull()
  })

  it('clear-store: an address that could not be read is asked for again, so syncing carries on once the internet is back', async () => {
    const s = mem()
    const d = fakeDrive({})
    const answers = [() => Promise.reject(new Error('no internet')), () => Promise.resolve('me@example.com')]
    d.drive.myEmail = () => (answers.shift() ?? (() => Promise.reject(new Error('asked too often'))))()
    const store = clearNameStore(s.store, d.drive, '')
    await expect(store.read('menu.json')).rejects.toThrow('no internet')
    expect(await store.read('menu.json')).toBeNull()
    expect(await store.owner?.()).toBe('me@example.com')
  })

  it('clear-store: other names pass straight through, with no rename', async () => {
    const s = mem()
    s.m.set('sharing.json', 'S')
    const d = fakeDrive({})
    const store = clearNameStore(s.store, d.drive, '')
    expect(await store.read('sharing.json')).toBe('S')
    expect(await store.read('menu.unreadable.json')).toBeNull()
    expect(d.done).toEqual([])
    expect(store.kind).toBe(s.store.kind)
    expect(store.label).toBe(s.store.label)
  })
})

describe('sharing an app', () => {
  const OWN = 'test-me@example.com-menu-planner.json'
  const FOR = 'me@example.com-menu-planner-for-them@example.com.json'
  const CHOICE = { all: false, keys: ['m1'] }
  const TERMS = newTerms(CHOICE, false)
  const textFor = (t: Terms) => 'for ' + t.choice.keys.join('+') + (t.decide ? ' decide' : '')
  const agree = () => newTerms({ all: false, keys: ['back'] }, false)
  /** A clock on which each look is a minute after the last. */
  const minutes = () => { let at = 0; return () => (at += 60_000) }
  function deps(d: SharingDrive, store: TextStore, picked = true, now = minutes(), file = 'menu.json') {
    const log: string[] = []
    return {
      log,
      api: sharingApi({
        drive: d, store, file, now, prefix: 'test-', app: 'menu', appName: 'Menu planner', base: 'https://x.io/apps/test/',
        pick: (id, email) => { log.push(`pick ${id} ${email}`); return Promise.resolve(picked) },
      }),
    }
  }
  const HAVE = { [OWN]: 'MINE', ['test-' + FOR]: 'PART', 'test-me@example.com-trip-planner-for-them@example.com.json': 'TRIPPART' }
  const invite = (id: string) => inviteMessage(ME, 'Menu planner', inviteLink('https://x.io/apps/test/', 'menu', id, ME))
  const OLD = { partners: [{ email: THEM, file: 'menu.json', fileId: 'OLDTHEIRS' }], sharedWith: [{ email: THEM, file: 'menu.json' }] }

  it('api-load: nothing saved yet is empty sharing', async () => {
    const s = mem()
    expect(await deps(fakeDrive({}).drive, s.store).api.load()).toEqual(emptySharing())
  })

  it('api-share: makes a file for that person only, shares it, and records the terms; the whole file is never shared', async () => {
    const s = mem()
    const d = fakeDrive(HAVE)
    const next = await deps(d.drive, s.store).api.share('  them@example.com ', CHOICE, false, textFor)
    expect(s.m.get(FOR)).toBe('for m1')
    expect(d.done).toEqual([`share PART ${THEM} ${invite('PART')}`])
    expect(next.sharedWith).toEqual([{ email: THEM, file: 'menu.json', terms: TERMS }])
    expect(JSON.parse(s.m.get(SHARING_FILE) ?? '')).toEqual(next)
  })

  it('api-share: changing what someone gets saves their file again, with no new email, and keeps what was decided', async () => {
    const s = mem()
    const answers = [{ collection: 'meals', id: 'm1', at: 'x', ok: false }]
    s.m.set(SHARING_FILE, JSON.stringify({ partners: [], sharedWith: [{ email: THEM, file: 'menu.json', terms: { ...TERMS, answers } }] }))
    const d = fakeDrive(HAVE)
    const next = await deps(d.drive, s.store).api.share(THEM, { all: false, keys: ['m2'] }, true, textFor)
    expect(s.m.get(FOR)).toBe('for m2 decide')
    expect(d.done).toEqual([])
    expect(next.sharedWith[0].terms).toEqual({ ...TERMS, choice: { all: false, keys: ['m2'] }, decide: true, answers })
  })

  it('api-share: an older whole-file share starts again with its own file and a new invite', async () => {
    const s = mem()
    s.m.set(SHARING_FILE, JSON.stringify(OLD))
    const d = fakeDrive(HAVE)
    const next = await deps(d.drive, s.store).api.share(THEM, CHOICE, false, textFor)
    expect(d.done).toEqual([`share PART ${THEM} ${invite('PART')}`, `unshare MINE ${THEM}`])
    expect(next).toEqual({ partners: [], sharedWith: [{ email: THEM, file: 'menu.json', terms: TERMS }] })
  })

  it('api-share: a wrong address or nothing ticked is refused before anything is saved', async () => {
    const s = mem()
    const d = fakeDrive(HAVE)
    const { api } = deps(d.drive, s.store)
    await expect(api.share('them', CHOICE, false, textFor)).rejects.toThrow(NOT_AN_EMAIL)
    await expect(api.share(THEM, { all: false, keys: [] }, false, textFor)).rejects.toThrow(NOTHING_CHOSEN)
    expect([d.done, s.m.size]).toEqual([[], 0])
  })

  it('api-accept: picks the file as this person, records the owner, and shares back on the terms worked out from it', async () => {
    const s = mem()
    const d = fakeDrive(HAVE, { THEIRS: 'WHAT THEY GAVE' }, { THEIRS: THEM })
    const { api, log } = deps(d.drive, s.store)
    const asked: unknown[] = []
    const next = await api.accept('THEIRS', THEM, (...given) => { asked.push(given); return agree() }, textFor)
    expect(log).toEqual([`pick THEIRS ${ME}`])
    expect(asked).toEqual([['WHAT THEY GAVE', null]])
    expect(d.done).toEqual([`share PART ${THEM} ${invite('PART')}`])
    expect(s.m.get(FOR)).toBe('for back')
    expect(next).toEqual({ partners: [{ email: THEM, file: 'menu.json', fileId: 'THEIRS' }], sharedWith: [{ email: THEM, file: 'menu.json', terms: agree() }] })
  })

  it('api-accept: when already shared with the owner, does not share again', async () => {
    const s = mem()
    s.m.set(SHARING_FILE, JSON.stringify({ partners: [], sharedWith: [{ email: THEM, file: 'menu.json', terms: TERMS }] }))
    const d = fakeDrive(HAVE, { THEIRS: 'X' }, { THEIRS: THEM })
    const next = await deps(d.drive, s.store).api.accept('THEIRS', THEM, agree, textFor)
    expect(d.done).toEqual([])
    expect(next).toEqual({ partners: [{ email: THEM, file: 'menu.json', fileId: 'THEIRS' }], sharedWith: [{ email: THEM, file: 'menu.json', terms: TERMS }] })
  })

  it('api-accept: an older whole-file share is closed once the new one is accepted', async () => {
    const s = mem()
    s.m.set(SHARING_FILE, JSON.stringify(OLD))
    const d = fakeDrive(HAVE, { THEIRS: 'X' }, { THEIRS: THEM })
    const next = await deps(d.drive, s.store).api.accept('THEIRS', THEM, agree, textFor)
    expect(d.done).toEqual([`share PART ${THEM} ${invite('PART')}`, `unshare MINE ${THEM}`])
    expect(next).toEqual({ partners: [{ email: THEM, file: 'menu.json', fileId: 'THEIRS' }], sharedWith: [{ email: THEM, file: 'menu.json', terms: agree() }] })
  })

  it('api-accept: not picked changes nothing', async () => {
    const s = mem()
    const d = fakeDrive(HAVE, { THEIRS: 'X' }, { THEIRS: THEM })
    await expect(deps(d.drive, s.store, false).api.accept('THEIRS', THEM, agree, textFor)).rejects.toThrow(NOT_PICKED)
    expect([d.done, s.m.size]).toEqual([[], 0])
  })

  it('api-stop: takes access to every file they could read away and forgets the person', async () => {
    const s = mem()
    s.m.set(SHARING_FILE, JSON.stringify(OLD))
    const d = fakeDrive(HAVE)
    expect(await deps(d.drive, s.store).api.stop(THEM)).toEqual(emptySharing())
    expect(d.done).toEqual([`unshare MINE ${THEM}`, `unshare PART ${THEM}`])
  })

  it('api-check: reads each picked file for this app, skipping ones that are gone', async () => {
    const s = mem()
    s.m.set(SHARING_FILE, JSON.stringify({
      partners: [
        { email: THEM, file: 'menu.json', fileId: 'A' },
        { email: THEM, file: 'trip.json', fileId: 'T' },
        { email: 'gone@example.com', file: 'menu.json', fileId: 'GONE' },
        { email: 'b@example.com', file: 'menu.json', fileId: 'B' },
      ],
      sharedWith: [],
    }))
    const d = fakeDrive({}, { A: 'TEXT A', T: 'TRIP', B: 'TEXT B' })
    const { sharing, copies } = await deps(d.drive, s.store).api.check()
    expect(copies).toEqual([{ email: THEM, text: 'TEXT A', mine: null }, { email: 'b@example.com', text: 'TEXT B', mine: null }])
    expect(sharing.partners).toHaveLength(3)
  })

  const PAIRED = { partners: [{ email: THEM, file: 'menu.json', fileId: 'THEIRS' }], sharedWith: [{ email: THEM, file: 'menu.json', terms: TERMS }] }
  /** A Drive whose reads of THEIRS answer from `answers` in turn: text, 'gone' (null) or 'fail' (rejects). */
  function readsInTurn(answers: string[]) {
    const d = fakeDrive(HAVE)
    d.drive.readById = () => {
      const next = answers.shift() ?? 'gone'
      if (next === 'fail') return Promise.reject(new Error('Google Drive error 403'))
      return Promise.resolve(next === 'gone' ? null : next)
    }
    return d
  }

  it('api-gone: after checks a minute apart find their file gone, ends sharing on this side too', async () => {
    const s = mem()
    s.m.set(SHARING_FILE, JSON.stringify(PAIRED))
    const d = readsInTurn(['gone', 'gone'])
    const { api } = deps(d.drive, s.store)
    expect((await api.check()).copies).toEqual([])
    expect(d.done).toEqual([])
    expect(JSON.parse(s.m.get(SHARING_FILE) ?? '')).toEqual(PAIRED)
    expect((await api.check()).copies).toEqual([])
    expect(d.done).toEqual([`unshare PART ${THEM}`])
    expect(JSON.parse(s.m.get(SHARING_FILE) ?? '')).toEqual({ partners: [], sharedWith: [], ended: [STOPPED] })
  })

  it('api-gone: several checks within the same minute never end sharing', async () => {
    const s = mem()
    s.m.set(SHARING_FILE, JSON.stringify(PAIRED))
    const d = readsInTurn(['gone', 'gone', 'gone', 'gone'])
    let at = 0
    const { api } = deps(d.drive, s.store, true, () => at)
    for (at of [0, 1_000, GONE_AFTER_MS - 1]) await api.check()
    expect(d.done).toEqual([])
    at = GONE_AFTER_MS
    await api.check()
    expect(d.done).toEqual([`unshare PART ${THEM}`])
  })

  it('api-accept-other: a file whose owner is not the person the link names is refused, and nothing is shared', async () => {
    const s = mem()
    const d = fakeDrive(HAVE, { THEIRS: 'X' }, { THEIRS: THEM })
    const { api, log } = deps(d.drive, s.store)
    await expect(api.accept('THEIRS', 'friend@example.com', agree, textFor)).rejects.toThrow(wrongOwner(THEM, 'friend@example.com'))
    expect(log).toEqual([`pick THEIRS ${ME}`])
    expect(d.done).toEqual([])
    expect(s.m.has(SHARING_FILE)).toBe(false)
  })

  it('api-accept-again: someone already accepted who invites again is shared back with again', async () => {
    const s = mem()
    s.m.set(SHARING_FILE, JSON.stringify(PAIRED))
    const d = fakeDrive(HAVE, { THEIRS: 'X' }, { THEIRS: THEM })
    await deps(d.drive, s.store).api.accept('THEIRS', THEM, agree, textFor)
    expect(d.done).toHaveLength(1)
    expect(d.done[0]).toContain(`share PART ${THEM}`)
  })

  it('api-turns: two apps that change sharing.json at the same moment keep both changes', async () => {
    let last: Promise<unknown> = Promise.resolve()
    const request = (_name: string, _options: unknown, work: () => Promise<unknown>) => { const mine = last.then(work); last = mine.catch(() => undefined); return mine }
    vi.stubGlobal('navigator', { locks: { request } })
    try {
      const s = mem()
      const { api } = deps(fakeDrive(HAVE).drive, s.store)
      const trip = deps(fakeDrive(HAVE).drive, s.store, true, undefined, 'trip.json').api
      await Promise.all([api.share(THEM, CHOICE, false, textFor), trip.share(THEM, CHOICE, false, textFor)])
      expect(parseSharing(s.m.get(SHARING_FILE) ?? null).sharedWith.map((x) => x.file).sort()).toEqual(['menu.json', 'trip.json'])
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('api-gone: a read that works sets the count back, and a failed read counts for nothing', async () => {
    const s = mem()
    s.m.set(SHARING_FILE, JSON.stringify(PAIRED))
    const d = readsInTurn(['gone', 'TEXT', 'gone', 'fail', 'fail', 'gone'])
    const { api } = deps(d.drive, s.store)
    expect((await api.check()).copies).toEqual([])
    expect((await api.check()).copies).toEqual([{ email: THEM, text: 'TEXT', mine: null }])
    expect((await api.check()).copies).toEqual([])
    expect((await api.check()).copies).toEqual([])
    expect((await api.check()).copies).toEqual([])
    expect(d.done).toEqual([])
    await api.check()
    expect(d.done).toEqual([`unshare PART ${THEM}`])
  })

  it('api-gone: when ending fails, the check still resolves and the next check tries again', async () => {
    const s = mem()
    s.m.set(SHARING_FILE, JSON.stringify(PAIRED))
    const d = readsInTurn(['gone', 'gone', 'gone'])
    let failNext = true
    const unshare = d.drive.unshare
    d.drive.unshare = (id, email) => {
      if (failNext) { failNext = false; return Promise.reject(new Error('Google Drive error 500')) }
      return unshare(id, email)
    }
    const { api } = deps(d.drive, s.store)
    await api.check()
    expect((await api.check()).copies).toEqual([])
    expect(JSON.parse(s.m.get(SHARING_FILE) ?? '')).toEqual(PAIRED)
    await api.check()
    expect(d.done).toEqual([`unshare PART ${THEM}`])
    expect(JSON.parse(s.m.get(SHARING_FILE) ?? '').ended).toEqual([STOPPED])
  })

  it('api-dismiss: forgets the note', async () => {
    const s = mem()
    s.m.set(SHARING_FILE, JSON.stringify({ partners: [], sharedWith: [], ended: [THEM] }))
    expect(await deps(fakeDrive({}).drive, s.store).api.dismiss(THEM)).toEqual(emptySharing())
    expect(JSON.parse(s.m.get(SHARING_FILE) ?? '')).toEqual(emptySharing())
  })
})
