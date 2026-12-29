// @vitest-environment jsdom
// Two people, each with their own Drive, sharing Trip planner and Retirement planner end to end, on a made-up Drive.
import { render, renderHook, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { appSharing, type AppSharing } from '../src/appSharing.ts'
import { parseHash } from '../src/shared/router.ts'
import { clearName, SHARING_FILE, type SharingDrive } from '../src/shared/sharing.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { RetirementApp } from '../src/retirement/RetirementApp.tsx'
import { emptyRetirement } from '../src/retirement/types.ts'
import * as retirementFile from '../src/retirement/transfer.ts'
import { TripApp } from '../src/trip/TripApp.tsx'
import { exportJson, parseJson } from '../src/trip/transfer.ts'
import { emptyTrips, type TripData } from '../src/trip/types.ts'
import { useTrips } from '../src/trip/useTrips.ts'

interface Kept { owner: string; name: string; text: string; readers: Set<string> }
const A = 'a@example.com'
const B = 'b@example.com'
const NOW = '2027-01-01T00:00:00.000Z'
const trips = (id: string, name: string): TripData => ({ ...emptyTrips(), trips: [{ id, name, start: '2027-03-01', end: '2027-03-05', updatedAt: NOW }] })

let files: Map<string, Kept>
let emails: { to: string; message: string }[]
const find = (owner: string, name: string) => [...files].find(([, f]) => f.owner === owner && f.name === name) ?? null

function person(me: string): { store: TextStore; sharing: AppSharing; text: (file: string) => string } {
  const at = (name: string) => clearName(me, name)
  const store: TextStore = {
    kind: 'drive', label: 'Google Drive',
    read: async (name) => find(me, at(name))?.[1].text ?? null,
    write: async (name, text) => {
      const found = find(me, at(name))
      if (found !== null) found[1].text = text
      else files.set('F' + String(files.size + 1), { owner: me, name: at(name), text, readers: new Set() })
    },
  }
  const drive: SharingDrive = {
    myEmail: async () => me,
    ownFileId: async (name) => find(me, name)?.[0] ?? null,
    share: async (id, email, message) => { files.get(id)?.readers.add(email); emails.push({ to: email, message }) },
    unshare: async (id, email) => { files.get(id)?.readers.delete(email) },
    readById: async (id) => { const f = files.get(id); return f !== undefined && f.readers.has(me) ? f.text : null },
    owner: async (id) => files.get(id)?.owner ?? '',
    rename: async () => false,
  }
  const sharing = appSharing({ drive, store, prefix: '', base: 'https://x.io/', pick: async (id) => files.get(id)?.readers.has(me) === true }, store)
  return { store, sharing, text: (file) => find(me, at(file))?.[1].text ?? '' }
}
const link = () => { const m = emails.at(-1)?.message ?? ''; return m.slice(m.indexOf('#/')) }
const appProps = { canUseFolder: false, onUseBrowser: () => undefined, onUseFolder: () => undefined, onUseDrive: null }

describe('appSharing', () => {
  beforeEach(() => { files = new Map(); emails = [] })

  it('trip: each sees the other person\'s trips, and stopping ends it for that app only', async () => {
    const a = person(A)
    const b = person(B)
    await a.store.write('trip.json', exportJson(trips('t1', 'Lisbon')))
    await b.store.write('trip.json', exportJson(trips('t2', 'Kyoto')))
    await a.store.write('retirement.json', retirementFile.exportJson(emptyRetirement()))
    await a.sharing.trip.share(B)
    await a.sharing.retirement.share(B)
    emails.pop()
    expect(emails[0].message).toContain('is sharing their Trip planner with you')
    const invite = parseHash(link())
    expect([invite.app, invite.view, invite.params.from]).toEqual(['trip', 'accept', A])
    await b.sharing.trip.accept(invite.params.file, A)
    await a.sharing.trip.accept(parseHash(link()).params.file, B)

    const mine = renderHook(() => useTrips(a.store, () => new Date(NOW), a.sharing.trip.others))
    await waitFor(() => expect(mine.result.current.data.trips.map((t) => t.name).sort()).toEqual(['Kyoto', 'Lisbon']))
    await waitFor(() => expect(parseJson(a.text('trip.json')).trips).toHaveLength(2))
    const theirs = renderHook(() => useTrips(b.store, () => new Date(NOW), b.sharing.trip.others))
    await waitFor(() => expect(theirs.result.current.data.trips).toHaveLength(2))

    // A change made by one reaches the other on Sync now, and never writes the other's file.
    act(() => { mine.result.current.run((d) => ({ ...d, trips: d.trips.map((t) => (t.id === 't2' ? { ...t, name: 'Osaka', updatedAt: '2027-01-02T00:00:00.000Z' } : t)) })) })
    await waitFor(() => expect(a.text('trip.json')).toContain('Osaka'))
    expect(b.text('trip.json')).toContain('Kyoto')
    act(() => theirs.result.current.syncNow())
    await waitFor(() => expect(theirs.result.current.data.trips.map((t) => t.name).sort()).toEqual(['Lisbon', 'Osaka']))

    await b.sharing.trip.stop(A)
    await a.sharing.trip.others()
    const later = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 60_000)
    await a.sharing.trip.others()
    later.mockRestore()
    expect(await a.sharing.trip.load()).toEqual({ partners: [], sharedWith: [], ended: [{ email: B, file: 'trip.json' }] })
    expect(await a.sharing.retirement.load()).toEqual({ partners: [], sharedWith: [{ email: B, file: 'retirement.json' }] })
    expect(a.text(SHARING_FILE)).toContain('retirement.json')
  })

  it('trip-pages: the invite opens Accept, then Settings shows who it is shared with', async () => {
    const a = person(A)
    const b = person(B)
    await a.store.write('trip.json', exportJson(trips('t1', 'Lisbon')))
    await a.sharing.trip.share(B)
    const went: string[] = []
    const props = { ...appProps, store: b.store, geminiKey: '', onGeminiKey: () => undefined, fetchFn: async () => { throw new Error('no network in tests') }, go: (h: string) => { went.push(h) }, sharing: b.sharing.trip }
    const { rerender } = render(<TripApp {...props} route={parseHash(link())} />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Accept a shared Trip planner' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }))
    await waitFor(() => expect(went).toEqual(['#/trip/settings']))
    rerender(<TripApp {...props} route={parseHash('#/trip/settings')} />)
    expect(await screen.findByRole('button', { name: 'Stop sharing with ' + A })).toBeTruthy()
    expect((await screen.findAllByText(/Lisbon/)).length).toBeGreaterThan(0)
  })

  it('retirement-pages: the invite opens Accept, then Settings shows who it is shared with', async () => {
    const a = person(A)
    const b = person(B)
    await a.store.write('retirement.json', retirementFile.exportJson({ ...emptyRetirement(), defaults: [{ id: 'defaults', savingsRate: 4, superGrowth: 6, inflation: 3.5, updatedAt: NOW }] }))
    await a.sharing.retirement.share(B)
    const went: string[] = []
    const props = { ...appProps, store: b.store, go: (h: string) => { went.push(h) }, sharing: b.sharing.retirement }
    const { rerender } = render(<RetirementApp {...props} route={parseHash(link())} />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Accept a shared Retirement planner' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }))
    await waitFor(() => expect(went).toEqual(['#/retirement/settings']))
    await waitFor(() => expect(b.text('retirement.json')).toContain('3.5'))
    rerender(<RetirementApp {...props} route={parseHash('#/retirement/settings')} />)
    expect(await screen.findByRole('button', { name: 'Stop sharing with ' + A })).toBeTruthy()
    expect((screen.getByLabelText('Inflation (% a year)') as HTMLInputElement).value).toBe('3.5')
  })

  it('no-drive: Settings says sharing needs Google Drive', async () => {
    const { store } = person(A)
    render(<RetirementApp {...appProps} store={{ ...store, kind: 'browser' }} go={() => undefined} route={parseHash('#/retirement/settings')} />)
    expect(await screen.findByText('Sharing works through Google Drive. Choose Google Drive above, then come back here.')).toBeTruthy()
  })
})
