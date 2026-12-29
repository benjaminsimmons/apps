// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AcceptShareView } from '../src/shared/AcceptShareView.tsx'
import { ChangesPage } from '../src/shared/ChangesPage.tsx'
import { SharePanel, syncTime } from '../src/shared/SharePanel.tsx'
import { ShareMark, ShareMenuItem, ShareNote, ShareProvider } from '../src/shared/ShareContext.tsx'
import { newTerms } from '../src/shared/shareTerms.ts'
import { changeText } from '../src/shared/shareText.ts'
import type { ShareState } from '../src/shared/useSharing.ts'
import { SHARE_SCENARIOS } from '../src/retirement/shareScenarios.ts'
import { SHARE_TRIPS } from '../src/trip/shareTrips.ts'

// Made-up people; no real Google calls.
const THEM = 'them@example.com'
const FILE = 'trip.json'
function state(more: Partial<ShareState> = {}): ShareState {
  const done = () => vi.fn(() => Promise.resolve())
  return {
    list: { partners: [], sharedWith: [] }, items: [{ key: 't1', label: 'Lisbon' }, { key: 't2', label: 'Kyoto' }], extras: [{ key: 'pages', label: 'Saved pages' }],
    review: [], marks: [], decidedBy: [], apart: [], share: done(), accept: done(), stop: done(), dismiss: done(), decide: done(), seen: done(), ...more,
  }
}
const panel = (share: ShareState | null, syncedAt: Date | null = null, onSyncNow = () => undefined) => render(<SharePanel appName="Trip planner" share={share} syncedAt={syncedAt} onSyncNow={onSyncNow} />)
const sharedWith = (terms = newTerms({ all: false, keys: ['t1'] }, false)) => ({ partners: [{ email: THEM, file: FILE, fileId: 'F' }], sharedWith: [{ email: THEM, file: FILE, terms }] })
const box = (inside: HTMLElement, name: string | RegExp) => within(inside).getByLabelText(name) as HTMLInputElement

describe('SharePanel', () => {
  afterEach(cleanup)

  it('sync-time', () => expect(syncTime(new Date(2027, 0, 1, 9, 5))).toBe('09:05'))

  it('new: nothing is ticked to start with, and what is ticked is what is shared', async () => {
    const share = state()
    panel(share)
    const form = screen.getByRole('button', { name: 'Share' }).closest('form')!
    expect(within(form).getAllByRole('checkbox').some((c) => (c as HTMLInputElement).checked)).toBe(false)
    await userEvent.type(screen.getByLabelText('Their Google address'), ' ' + THEM)
    await userEvent.click(box(form, 'Lisbon'))
    await userEvent.click(box(form, /^I decide/))
    await userEvent.click(screen.getByRole('button', { name: 'Share' }))
    expect(share.share).toHaveBeenCalledWith(THEM, { all: false, keys: ['t1'] }, true)
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Shared with ' + THEM + '. Google has emailed them a link.'))
    expect((screen.getByLabelText('Their Google address') as HTMLInputElement).value).toBe('')
  })

  it('everything: ticks every item but not the extras, which stay a choice of their own', async () => {
    const share = state()
    panel(share)
    const form = screen.getByRole('button', { name: 'Share' }).closest('form')!
    await userEvent.click(box(form, /^Everything/))
    expect([box(form, 'Kyoto').checked, box(form, 'Kyoto').disabled, box(form, 'Saved pages').checked]).toEqual([true, true, false])
    await userEvent.click(box(form, 'Saved pages'))
    await userEvent.type(screen.getByLabelText('Their Google address'), THEM)
    await userEvent.click(screen.getByRole('button', { name: 'Share' }))
    expect(share.share).toHaveBeenCalledWith(THEM, { all: true, keys: ['pages'] }, false)
  })

  it('person: shows what they get, saves a change to it, and stops', async () => {
    const share = state({ list: sharedWith() })
    panel(share)
    await userEvent.click(screen.getByText(THEM, { selector: 'summary' }))
    const person = screen.getByText(THEM, { selector: 'summary' }).closest('details')!
    expect([box(person, 'Lisbon').checked, box(person, 'Kyoto').checked]).toEqual([true, false])
    await userEvent.click(box(person, 'Lisbon'))
    await userEvent.click(box(person, 'Kyoto'))
    await userEvent.click(screen.getByRole('button', { name: 'Save for ' + THEM }))
    expect(share.share).toHaveBeenCalledWith(THEM, { all: false, keys: ['t2'] }, false)
    await userEvent.click(screen.getByRole('button', { name: 'Stop sharing with ' + THEM }))
    expect(share.stop).toHaveBeenCalledWith(THEM)
  })

  it('person: says when they decide, when nothing has come back, when it is an older share, and what is kept apart', () => {
    panel(state({ list: sharedWith(), decidedBy: [{ email: THEM, keys: ['t1'] }], apart: [{ email: THEM, labels: ['Saved pages'] }] }))
    const person = screen.getByText(THEM, { selector: 'summary' }).closest('details')!
    expect(person.textContent).toContain(THEM + ' decides on your changes.')
    expect(person.textContent).toContain('you have your own: Saved pages.')
    expect(within(person).queryByLabelText(/^I decide/)).toBeNull()
    cleanup()
    panel(state({ list: { partners: [], sharedWith: [{ email: THEM, file: FILE }] } }))
    const older = screen.getByText(THEM, { selector: 'summary' }).closest('details')!
    expect(older.textContent).toContain('Nothing has come back from them yet.')
    expect(older.textContent).toContain('They get everything in your Trip planner')
    expect(box(older, 'Saved pages').checked).toBe(true)
  })

  it('ended, sync and errors', async () => {
    const onSync = vi.fn()
    const share = state({ list: { ...sharedWith(), ended: [{ email: 'x@example.com', file: FILE }] }, stop: vi.fn(() => Promise.reject(new Error('Google Drive error 500'))) })
    panel(share, new Date(2027, 0, 1, 10, 42), onSync)
    await userEvent.click(screen.getByRole('button', { name: 'OK, x@example.com stopped sharing' }))
    expect(share.dismiss).toHaveBeenCalledWith('x@example.com')
    expect(screen.getByText(/Last synced at 10:42/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Sync now' }))
    expect(onSync).toHaveBeenCalled()
    await userEvent.click(screen.getByText(THEM, { selector: 'summary' }))
    await userEvent.click(screen.getByRole('button', { name: 'Stop sharing with ' + THEM }))
    expect((await screen.findByRole('alert')).textContent).toBe('Google Drive error 500')
  })
})

describe('AcceptShareView', () => {
  afterEach(cleanup)
  const view = (share: ShareState | null, fileId: string, onAccepted = vi.fn()) => render(<AcceptShareView appName="Trip planner" share={share} fileId={fileId} from={THEM} onAccepted={onAccepted} />)

  it('accept: says what happens, accepts, or says what went wrong', async () => {
    const share = state()
    const onAccepted = vi.fn()
    view(share, 'F1', onAccepted)
    expect(screen.getByText(/Nothing else of yours is shared unless you tick it/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }))
    expect(share.accept).toHaveBeenCalledWith('F1', THEM)
    await waitFor(() => expect(onAccepted).toHaveBeenCalled())
    cleanup()
    view(state({ accept: () => Promise.reject(new Error('No')) }), 'F1')
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }))
    expect((await screen.findByRole('alert')).textContent).toBe('No')
  })

  it('cannot: no Drive, or no file in the link', () => {
    view(null, 'F1')
    expect(screen.getByText(/choose Google Drive in Settings first/)).toBeTruthy()
    cleanup()
    view(state(), '')
    expect(screen.getByText(/missing the shared file/)).toBeTruthy()
  })
})

describe('changes and marks', () => {
  afterEach(cleanup)
  const rec = (id: string, more: object = {}) => ({ id, updatedAt: '2027-01-01T00:00:00.000Z', ...more })
  const booking = (more: object) => rec('b1', { tripId: 't1', title: 'Flight', time: '9:15', notes: '', booked: false, ...more })
  const change = (mine: object | null, theirs: object) => ({ id: 'c', key: 't1', newItem: false, parts: [{ collection: 'bookings', key: 't1', newItem: false, at: 'x', mine: mine as never, theirs: theirs as never }] })
  const labels = [{ key: 't1', label: 'Lisbon' }]

  it('words: says what is different, in words a person knows', () => {
    expect(changeText(SHARE_TRIPS, change(booking({}), booking({ time: '11:40', booked: true })), labels)).toEqual({ title: 'Flight', within: 'Lisbon', lines: ['Time: 9:15, now 11:40', 'Booked: no, now yes'] })
    expect(changeText(SHARE_TRIPS, change(booking({}), booking({ deleted: true, title: 'X' })), labels)).toMatchObject({ title: 'Flight', lines: ['Deleted by them'] })
    expect(changeText(SHARE_TRIPS, change(null, booking({})), labels).lines).toEqual(['New booking'])
    expect(changeText(SHARE_TRIPS, change(booking({ notes: 'a' }), booking({ notes: '' })), labels).lines).toEqual(['Notes: a, now nothing'])
    const trip = { id: 'all t9', key: 't9', newItem: true, parts: [['bookings', booking({ tripId: 't9' })], ['trips', rec('t9', { name: 'Kyoto' })], ['bookings', booking({ tripId: 't9' })]].map(([collection, theirs]) => ({ collection: collection as string, key: 't9', newItem: true, at: 'x', mine: null, theirs: theirs as never })) }
    expect(changeText(SHARE_TRIPS, trip, labels)).toEqual({ title: 'Kyoto', within: '', lines: ['New trip, with 2 bookings'] })
  })

  it('words: a field inside a scenario\'s inputs has its own name, and a list only says it changed', () => {
    const scenario = (inputs: object) => rec('s', { name: 'Basic', inputs })
    const c = { id: 'c', key: 's', newItem: false, parts: [{ collection: 'scenarios', key: 's', newItem: false, at: 'x', mine: scenario({ retireAge: 60, incomes: [1] }) as never, theirs: scenario({ retireAge: 62, incomes: [2] }) as never }] }
    expect(changeText(SHARE_SCENARIOS, c, []).lines).toEqual(['Retirement age: 60, now 62', 'Pay changed'])
  })

  it('page: accepts or refuses one or all, and clears read answers', async () => {
    const one = change(booking({}), booking({ time: '11:40' }))
    const two = { ...change(null, booking({ title: 'Tram' })), id: 'd' }
    const answer = { collection: 'bookings', id: 'b1', at: 'x', ok: false }
    const share = state({ review: [{ email: THEM, change: one }, { email: THEM, change: two }], marks: [{ email: 'main@example.com', collection: 'bookings', id: 'b1', state: 'refused', answer, record: booking({}) as never }] })
    render(<ChangesPage app={SHARE_TRIPS} share={share} />)
    await userEvent.click(screen.getByRole('button', { name: 'Refuse Flight' }))
    expect(share.decide).toHaveBeenLastCalledWith(THEM, [one], false)
    await userEvent.click(screen.getByRole('button', { name: 'Accept all' }))
    expect(share.decide).toHaveBeenLastCalledWith(THEM, [one, two], true)
    expect(screen.getByRole('region', { name: 'Your changes, for main@example.com' }).textContent).toContain('Flight Refused')
    await userEvent.click(screen.getByRole('button', { name: 'OK, clear the answers' }))
    expect(share.seen).toHaveBeenCalledWith('main@example.com', [answer])
  })

  it('marks: beside a record, under its name, and in the menu with a count', () => {
    const share = state({
      list: sharedWith(), review: [{ email: THEM, change: change(null, booking({})) }], decidedBy: [{ email: THEM, keys: ['t1'] }],
      marks: [{ email: THEM, collection: 'bookings', id: 'b1', state: 'accepted', answer: null, record: null }, { email: THEM, collection: 'bookings', id: 'b1', state: 'waiting', answer: null, record: null }],
    })
    const all = (s: ShareState | null) => render(<ShareProvider app="trip" share={s}><ul><ShareMenuItem current={false} /></ul><ShareMark id="b1" /><ShareMark id="other" /><ShareNote of="t1" /><ShareNote of="t2" /></ShareProvider>)
    all(share)
    expect(screen.getAllByText('Waiting for ' + THEM)).toHaveLength(1)
    expect(screen.getAllByText(/decides on changes to this/)).toHaveLength(1)
    expect(screen.getByRole('link').getAttribute('href')).toBe('#/trip/changes')
    expect(screen.getByRole('link').textContent).toBe('Changes to review1')
    cleanup()
    all(state())
    expect(screen.queryByRole('link')).toBeNull()
  })
})
