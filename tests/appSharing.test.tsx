// @vitest-environment jsdom
// Two people, each with their own Drive, sharing parts of their apps end to end, on a made-up Drive.
import { render, renderHook, screen, waitFor, act, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { appSharing, type AppSharing } from '../src/appSharing.ts'
import { parseHash } from '../src/shared/router.ts'
import { SHARING_FILE } from '../src/shared/sharing.ts'
import { clearName, type SharingDrive } from '../src/shared/sharingDrive.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { ExerciseApp } from '../src/exercise/ExerciseApp.tsx'
import { MenuApp } from '../src/menu/MenuApp.tsx'
import { exportJson as menuText } from '../src/menu/transfer.ts'
import { emptyMenu, type MenuData } from '../src/menu/types.ts'
import { useMenu } from '../src/menu/useMenu.ts'
import { PlannerApp } from '../src/planner/PlannerApp.tsx'
import { RetirementApp } from '../src/retirement/RetirementApp.tsx'
import { TripApp } from '../src/trip/TripApp.tsx'
import { exportJson, parseJson } from '../src/trip/transfer.ts'
import { emptyTrips, type TripData } from '../src/trip/types.ts'
import { useTrips } from '../src/trip/useTrips.ts'

interface Kept { owner: string; name: string; text: string; readers: Set<string> }
const A = 'a@example.com'
const B = 'b@example.com'
const NOW = '2027-01-01T00:00:00.000Z'
const LATER = '2027-01-02T00:00:00.000Z'
const trips = (...ids: string[]): TripData => ({ ...emptyTrips(), trips: ids.map((id) => ({ id, name: id, start: '2027-03-01', end: '2027-03-05', updatedAt: NOW })), todos: ids.map((id) => ({ id: 'todo-' + id, tripId: id, title: 'Pack for ' + id, done: false, updatedAt: NOW })) })

let files: Map<string, Kept>
let emails: { to: string; message: string }[]
const find = (owner: string, name: string) => [...files].find(([, f]) => f.owner === owner && f.name === name) ?? null
const readable = (who: string) => [...files.values()].filter((f) => f.readers.has(who)).map((f) => f.text).join('\n')

function person(me: string): { store: TextStore; sharing: AppSharing; text: (file: string) => string } {
  const keep = (name: (n: string) => string): TextStore => ({
    kind: 'drive', label: 'Google Drive',
    read: async (n) => find(me, name(n))?.[1].text ?? null,
    write: async (n, text) => {
      const found = find(me, name(n))
      if (found !== null) found[1].text = text
      else files.set('F' + String(files.size + 1), { owner: me, name: name(n), text, readers: new Set() })
    },
  })
  const drive: SharingDrive = {
    myEmail: async () => me,
    ownFileId: async (name) => find(me, name)?.[0] ?? null,
    share: async (id, email, message) => { files.get(id)?.readers.add(email); emails.push({ to: email, message }) },
    unshare: async (id, email) => { files.get(id)?.readers.delete(email) },
    readById: async (id) => { const f = files.get(id); return f !== undefined && f.readers.has(me) ? f.text : null },
    owner: async (id) => files.get(id)?.owner ?? '',
    rename: async () => false,
  }
  const sharing = appSharing({ drive, store: keep((n) => n), prefix: '', base: 'https://x.io/', pick: async (id) => files.get(id)?.readers.has(me) === true })
  return { store: keep((n) => clearName(me, n)), sharing, text: (file) => find(me, clearName(me, file))?.[1].text ?? '' }
}
type Person = ReturnType<typeof person>
const invite = () => { const m = emails.at(-1)?.message ?? ''; return parseHash(m.slice(m.indexOf('#/'))) }
const appProps = { canUseFolder: false, onUseBrowser: () => undefined, onUseFolder: () => undefined, onUseDrive: null, geminiKey: '', onGeminiKey: () => undefined, fetchFn: async () => { throw new Error('no network in tests') } }
const tripsOf = (p: Person, at = NOW) => renderHook(() => useTrips(p.store, () => new Date(at), p.sharing.trip, () => () => undefined))
type Hook = ReturnType<typeof tripsOf>
const names = (h: Hook) => h.result.current.data.trips.filter((t) => t.deleted !== true).map((t) => t.name).sort()
const sync = async (h: Hook) => { await act(async () => { h.result.current.syncNow(); await new Promise((r) => setTimeout(r, 20)) }) }
const change = async (h: Hook, edit: (d: TripData) => TripData) => { await act(async () => { h.result.current.run(edit); await new Promise((r) => setTimeout(r, 5)) }) }

/** A shares Lisbon with B, who accepts; then A accepts what comes back. */
async function pair(decide: boolean) {
  const [a, b] = [person(A), person(B)]
  await a.store.write('trip.json', exportJson(trips('lisbon', 'secret')))
  await b.store.write('trip.json', exportJson(trips('kyoto')))
  const [mine, theirs] = [tripsOf(a), tripsOf(b, LATER)]
  await waitFor(() => expect(mine.result.current.loaded && theirs.result.current.loaded).toBe(true))
  await act(() => mine.result.current.share!.share(B, { all: false, keys: ['lisbon'] }, decide))
  await act(() => theirs.result.current.share!.accept(invite().params.file, A))
  await sync(theirs)
  await act(() => mine.result.current.share!.accept(invite().params.file, B))
  await sync(mine)
  return { a, b, mine, theirs }
}

describe('appSharing', () => {
  beforeEach(() => { cleanup(); files = new Map(); emails = [] })

  it('choose: only what is ticked ever reaches the other person\'s Drive files, and changes go both ways', async () => {
    const { a, b, mine, theirs } = await pair(false)
    expect(names(theirs)).toEqual(['kyoto', 'lisbon'])
    expect(names(mine)).toEqual(['lisbon', 'secret'])
    expect(readable(B)).not.toMatch(/secret/)
    expect(readable(A)).not.toMatch(/kyoto/)
    await change(theirs, (d) => ({ ...d, trips: d.trips.map((t) => (t.id === 'lisbon' ? { ...t, name: 'Porto', updatedAt: LATER } : t)) }))
    expect(a.text('trip.json')).not.toContain('Porto')
    await sync(theirs)
    await sync(mine)
    expect(names(mine)).toEqual(['Porto', 'secret'])
    // Added later, and shared once ticked.
    await act(() => mine.result.current.share!.share(B, { all: true, keys: [] }, false))
    await sync(theirs)
    expect(names(theirs)).toEqual(['Porto', 'kyoto', 'secret'])
    expect(parseJson(b.text('trip.json')).trips).toHaveLength(3)
    expect(emails).toHaveLength(2)
  })

  it('decide: changes wait, show as waiting, and are accepted or put back in both copies', async () => {
    const { mine, theirs } = await pair(true)
    expect(theirs.result.current.share?.decidedBy).toEqual([{ email: A, keys: ['lisbon'] }])
    await change(theirs, (d) => ({ ...d,
      trips: d.trips.map((t) => (t.id === 'lisbon' ? { ...t, name: 'Porto', updatedAt: LATER } : t)),
      todos: [...d.todos.map((t) => (t.id === 'todo-lisbon' ? { ...t, deleted: true, updatedAt: LATER } : t)), { id: 'tram', tripId: 'lisbon', title: 'Tram', done: false, updatedAt: LATER }] }))
    await sync(theirs)
    await sync(mine)
    expect(names(mine)).toEqual(['lisbon', 'secret'])
    const review = mine.result.current.share!.review
    expect(review.map((r) => r.change.id)).toEqual(['trips lisbon', 'todos tram', 'todos todo-lisbon'])
    expect(theirs.result.current.share?.marks.map((m) => m.id + ' ' + m.state)).toEqual(['lisbon waiting', 'todo-lisbon waiting', 'tram waiting'])
    await act(() => mine.result.current.share!.decide(B, [review[0].change], true))
    await act(() => mine.result.current.share!.decide(B, [review[1].change, review[2].change], false))
    expect(names(mine)).toEqual(['Porto', 'secret'])
    expect(mine.result.current.share?.review).toEqual([])
    await sync(mine)
    await sync(theirs)
    expect(theirs.result.current.data.todos.find((t) => t.id === 'todo-lisbon')?.deleted).not.toBe(true)
    expect(theirs.result.current.data.todos.some((t) => t.id === 'tram')).toBe(true)
    const marks = theirs.result.current.share!.marks
    expect(marks.map((m) => m.id + ' ' + m.state)).toEqual(['lisbon accepted', 'tram refused', 'todo-lisbon refused'])
    await act(() => theirs.result.current.share!.seen(A, marks.flatMap((m) => m.answer ?? [])))
    expect(theirs.result.current.share?.marks).toEqual([])
    await sync(mine)
    expect(mine.result.current.share?.review).toEqual([])
  })

  it('unticked: is not given again by a check made before my own file is read, or when it cannot be', async () => {
    const { a } = await pair(false)
    const text = a.text('trip.json')
    const kept = () => JSON.parse(a.text(SHARING_FILE)).sharedWith[0].terms.choice.keys as string[]
    const unticked = tripsOf(a)
    await waitFor(() => expect(unticked.result.current.share?.list).toBeTruthy())
    await act(() => unticked.result.current.share!.share(B, { all: false, keys: [] }, false))
    expect(readable(B)).not.toMatch(/lisbon/)
    unticked.unmount()
    const slow = renderHook(() => useTrips({ ...a.store, read: () => new Promise(() => undefined) }, () => new Date(LATER), a.sharing.trip, () => () => undefined))
    await sync(slow)
    await expect(slow.result.current.share!.share(B, { all: true, keys: [] }, false)).rejects.toThrow(/has not been read/)
    await a.store.write('trip.json', 'not a file of ours')
    const unreadable = tripsOf(a)
    await sync(unreadable)
    expect(kept()).toEqual([])
    expect(readable(B)).not.toMatch(/lisbon/)
    await a.store.write('trip.json', text)
  })

  it('unticked: another open device that has not caught up does not put it back', async () => {
    const { a, mine } = await pair(false)
    const laptop = tripsOf(a)
    await waitFor(() => expect(laptop.result.current.share?.list?.sharedWith).toHaveLength(1))
    await act(() => mine.result.current.share!.share(B, { all: false, keys: [] }, false))
    await change(laptop, (d) => ({ ...d, trips: d.trips.map((t) => (t.id === 'lisbon' ? { ...t, name: 'Private', updatedAt: LATER } : t)) }))
    await act(async () => { await new Promise((r) => setTimeout(r, 1800)) })
    expect(readable(B)).not.toMatch(/Private|lisbon/)
  })

  it('both decide: when each asked to, the one who accepts first gives way, so only one decides', async () => {
    const [a, b] = [person(A), person(B)]
    await a.store.write('trip.json', exportJson(trips('lisbon')))
    await b.store.write('trip.json', exportJson(trips('kyoto')))
    const [mine, theirs] = [tripsOf(a), tripsOf(b, LATER)]
    await waitFor(() => expect(mine.result.current.loaded && theirs.result.current.loaded).toBe(true))
    await act(() => mine.result.current.share!.share(B, { all: false, keys: ['lisbon'] }, true))
    const first = invite().params.file
    await act(() => theirs.result.current.share!.share(A, { all: false, keys: ['kyoto'] }, true))
    const second = invite().params.file
    await act(() => theirs.result.current.share!.accept(first, A))
    await act(() => mine.result.current.share!.accept(second, B))
    await sync(theirs)
    await sync(mine)
    expect([mine, theirs].map((h) => h.result.current.share?.decidedBy.length)).toEqual([0, 1])
  })

  it('stop: ends it for that app only, and each keeps what they have', async () => {
    const { a, b, mine, theirs } = await pair(false)
    await a.sharing.retirement.share(B, { all: true, keys: [] }, false, () => '{}')
    await act(() => theirs.result.current.share!.stop(A))
    await sync(mine)
    const later = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 60_000)
    await sync(mine)
    later.mockRestore()
    expect(mine.result.current.share?.list).toEqual({ partners: [], sharedWith: [], ended: [{ email: B, file: 'trip.json' }] })
    expect((await a.sharing.retirement.load()).sharedWith).toHaveLength(1)
    expect(a.text(SHARING_FILE)).toContain('retirement.json')
    expect(parseJson(b.text('trip.json')).trips.map((t) => t.id)).toContain('lisbon')
    expect(readable(B)).not.toMatch(/lisbon/)
  })

  it('later: a change by itself is saved for the other person without pressing Sync now', async () => {
    const { mine } = await pair(false)
    await change(mine, (d) => ({ ...d, trips: d.trips.map((t) => (t.id === 'lisbon' ? { ...t, name: 'Faro', updatedAt: LATER } : t)) }))
    await waitFor(() => expect(readable(B)).toContain('Faro'), { timeout: 4000 })
  })

  it('older: a whole Menu planner shared before still goes both ways, and choosing parts starts it again', async () => {
    const [a, b] = [person(A), person(B)]
    const menu = (id: string): MenuData => ({ ...emptyMenu(), meals: [{ id, name: id, ingredients: [], updatedAt: NOW }] })
    await a.store.write('menu.json', menuText(menu('tacos')))
    await b.store.write('menu.json', menuText(menu('soup')))
    const whole = (who: string) => { const f = find(who, clearName(who, 'menu.json'))!; f[1].readers.add(who === A ? B : A); return f[0] }
    const older = (other: string, fileId: string) => JSON.stringify({ partners: [{ email: other, file: 'menu.json', fileId }], sharedWith: [{ email: other, file: 'menu.json' }] })
    files.set('SA', { owner: A, name: SHARING_FILE, text: older(B, whole(B)), readers: new Set() })
    files.set('SB', { owner: B, name: SHARING_FILE, text: older(A, whole(A)), readers: new Set() })
    const open = (p: Person) => renderHook(() => useMenu(p.store, () => new Date(LATER), p.sharing.menu, () => () => undefined))
    const [mine, theirs] = [open(a), open(b)]
    const meals = (h: ReturnType<typeof open>) => h.result.current.data.meals.map((m) => m.id).sort()
    await waitFor(() => expect([meals(mine), meals(theirs)]).toEqual([['soup', 'tacos'], ['soup', 'tacos']]))
    await act(() => mine.result.current.share!.share(B, { all: false, keys: ['tacos'] }, true))
    expect(readable(B)).not.toMatch(/soup/)
    await act(() => theirs.result.current.share!.accept(invite().params.file, A))
    expect(readable(A)).not.toMatch(/soup/)
    await act(() => mine.result.current.share!.accept(invite().params.file, B))
    await act(async () => { theirs.result.current.run((d) => ({ ...d, meals: d.meals.map((m) => (m.id === 'tacos' ? { ...m, name: 'Fish tacos', updatedAt: LATER } : m)) })); await new Promise((r) => setTimeout(r, 5)) })
    for (const h of [theirs, mine]) await act(async () => { h.result.current.syncNow(); await new Promise((r) => setTimeout(r, 20)) })
    expect(mine.result.current.share?.review.map((r) => r.change.id)).toEqual(['meals tacos'])
  })

  it('pages: tick a trip, share it, and accept or refuse from the changes page', async () => {
    const { a, theirs } = await pair(true)
    await change(theirs, (d) => ({ ...d, trips: d.trips.map((t) => (t.id === 'lisbon' ? { ...t, name: 'Porto', start: '2027-03-02', updatedAt: LATER } : t)), todos: [...d.todos, { id: 'tram', tripId: 'lisbon', title: 'Tram', done: false, updatedAt: LATER }] }))
    await sync(theirs)
    cleanup()
    const page = (hash: string) => <TripApp {...appProps} store={a.store} sharing={a.sharing.trip} go={() => undefined} route={parseHash(hash)} />
    const { rerender } = render(page('#/trip/changes'))
    const from = await screen.findByRole('region', { name: 'Changes from ' + B })
    expect(within(from).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'PortoName: lisbon, now PortoFirst day: 2027-03-01, now 2027-03-02Accept Refuse', 'Tram in lisbonNew to-doAccept Refuse'])
    expect(screen.getByRole('link', { name: /Changes to review/ }).textContent).toContain('2')
    await userEvent.click(screen.getByRole('button', { name: 'Accept Porto' }))
    expect(await screen.findByText('Accepted Porto.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Refuse Tram' }))
    expect(await screen.findByText(/No changes are waiting/)).toBeTruthy()
    rerender(page('#/trip/settings'))
    const person = (await screen.findByText(B, { selector: 'summary' })).closest('details')!
    expect((within(person).getByRole('checkbox', { name: 'Porto', hidden: true }) as HTMLInputElement).checked).toBe(true)
    expect((within(person).getByRole('checkbox', { name: 'secret', hidden: true }) as HTMLInputElement).checked).toBe(false)
    const add = screen.getByRole('button', { name: 'Share' }).closest('form')!
    await userEvent.type(screen.getByLabelText('Their Google address'), 'new@example.com')
    await userEvent.click(within(add).getByRole('button', { name: 'Share' }))
    expect(await screen.findByText('Tick at least one thing to share with them.')).toBeTruthy()
    await userEvent.click(within(add).getByRole('checkbox', { name: 'secret' }))
    await userEvent.click(within(add).getByRole('radio', { name: /I decide on their changes/ }))
    await userEvent.click(within(add).getByRole('button', { name: 'Share' }))
    expect(await screen.findByText('Shared with new@example.com. Google has emailed them a link.')).toBeTruthy()
    expect(readable('new@example.com')).toMatch(/secret/)
    expect(readable('new@example.com')).not.toMatch(/Porto/)
  })

  it('every app: Settings offers sharing, Accept opens from its link, and the changes page opens', async () => {
    const { store, sharing } = person(A)
    const go = () => undefined
    for (const [app, name, page] of [
      ['planner', 'Planner', (hash: string) => <PlannerApp {...appProps} appUrl="https://x.io/" store={store} go={go} route={parseHash(hash)} sharing={sharing.planner} />],
      ['menu', 'Menu planner', (hash: string) => <MenuApp {...appProps} store={store} go={go} route={parseHash(hash)} sharing={sharing.menu} />],
      ['exercise', 'Exercise planner', (hash: string) => <ExerciseApp {...appProps} store={store} go={go} route={parseHash(hash)} sharing={sharing.exercise} />],
      ['retirement', 'Retirement planner', (hash: string) => <RetirementApp {...appProps} store={store} go={go} route={parseHash(hash)} sharing={sharing.retirement} />],
      ['trip', 'Trip planner', (hash: string) => <TripApp {...appProps} store={store} go={go} route={parseHash(hash)} sharing={sharing.trip} />],
    ] as const) {
      const { rerender } = render(page('#/' + app + '/settings'))
      expect(await screen.findByLabelText('Their Google address'), name).toBeTruthy()
      rerender(page('#/' + app + '/accept?file=F&from=' + B))
      expect(await screen.findByRole('heading', { level: 1, name: 'Accept a shared ' + name })).toBeTruthy()
      rerender(page('#/' + app + '/changes'))
      expect(await screen.findByRole('heading', { level: 1, name: 'Shared changes' })).toBeTruthy()
      cleanup()
    }
  })

  it('no-drive: Settings says sharing needs Google Drive', async () => {
    const { store } = person(A)
    render(<RetirementApp {...appProps} store={{ ...store, kind: 'browser' }} go={() => undefined} route={parseHash('#/retirement/settings')} />)
    expect(await screen.findByText('Sharing works through Google Drive. Choose Google Drive above, then come back here.')).toBeTruthy()
  })
})
