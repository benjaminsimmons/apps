// @vitest-environment jsdom
import type { Trip } from '../src/trip/types.ts'
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import { DATA_FILE, UNREADABLE_FILE } from '../src/trip/persist.ts'
import { exportJson, parseJson } from '../src/trip/transfer.ts'
import { addTrip, TRIP_NAME_BLANK } from '../src/trip/trips.ts'
import { emptyTrips, type TripData } from '../src/trip/types.ts'
import { LOAD_FAILED, systemClock, useTrips, type Change } from '../src/trip/useTrips.ts'
import { sampleData, sampleTrip } from './trip-fixtures.ts'

const NOW = new Date(2027, 0, 10, 9, 30)
const clock = () => NOW

function memStore(initial: string | null, failWrites = false): TextStore & { files: Map<string, string> } {
  const files = new Map<string, string>()
  if (initial !== null) files.set(DATA_FILE, initial)
  return {
    kind: 'browser', label: 'Test', files,
    read: async (name: string) => files.get(name) ?? null,
    write: async (name: string, text: string) => {
      if (failWrites) throw new Error('disk full')
      files.set(name, text)
    },
  }
}

describe('useTrips', () => {
  it('starts-empty', () => {
    const s = memStore(null)
    const { result } = renderHook(() => useTrips(s, clock))
    expect(result.current.loaded).toBe(false)
    expect(result.current.data).toEqual(emptyTrips())
  })
  it('loads', async () => {
    const s = memStore(exportJson(sampleData()))
    const { result } = renderHook(() => useTrips(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.data).toEqual(sampleData())
  })
  it('load-failed', async () => {
    const s = memStore('junk')
    const { result } = renderHook(() => useTrips(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.message).toBe(LOAD_FAILED)
    expect(result.current.data).toEqual(emptyTrips())
  })
  it('today', () => {
    const s = memStore(null)
    const { result } = renderHook(() => useTrips(s, clock))
    expect(result.current.today).toBe('2027-01-10')
  })
  it('run-ok', async () => {
    const s = memStore(null)
    const { result } = renderHook(() => useTrips(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    let ok = false
    act(() => { ok = result.current.run((d: TripData, now: Date) => addTrip(d, 'Lisbon', '2027-01-22', '2027-01-25', now, 'lis')) })
    expect(ok).toBe(true)
    expect(result.current.data.trips[0].name).toBe('Lisbon')
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(parseJson(s.files.get(DATA_FILE) ?? '').trips[0].updatedAt).toBe(NOW.toISOString())
    const f = memStore(null, true)
    const r2 = renderHook(() => useTrips(f, clock)).result
    await waitFor(() => expect(r2.current.loaded).toBe(true))
    act(() => { r2.current.run((d: TripData, now: Date) => addTrip(d, 'Lisbon', '2027-01-22', '2027-01-25', now, 'lis')) })
    await waitFor(() => expect(r2.current.saveState).toBe('failed'))
  })
  it('run-error', async () => {
    const s = memStore(null)
    const { result } = renderHook(() => useTrips(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    let ok = true
    act(() => { ok = result.current.run((d: TripData, now: Date) => addTrip(d, ' ', '2027-01-22', '2027-01-25', now, 'x')) })
    expect(ok).toBe(false)
    expect(result.current.message).toBe(TRIP_NAME_BLANK)
    expect(result.current.data).toEqual(emptyTrips())
    expect(() => act(() => { result.current.run(() => { throw new Error('boom') }) })).toThrow('boom')
  })
  it('save-order', async () => {
    const s = memStore(null)
    const { result } = renderHook(() => useTrips(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => {
      result.current.run((d: TripData, now: Date) => addTrip(d, 'A', '2027-01-22', '2027-01-25', now, 'a'))
      result.current.run((d: TripData, now: Date) => addTrip(d, 'B', '2027-01-22', '2027-01-25', now, 'b'))
    })
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(parseJson(s.files.get(DATA_FILE) ?? '').trips.map((t: Trip) => t.id)).toEqual(['a', 'b'])
  })
  it('store-switch', async () => {
    const first = memStore(exportJson(sampleData()))
    const other = sampleData()
    other.trips = [sampleTrip('bath', { name: 'Bath' })]
    const second = memStore(exportJson({ ...other, bookings: [], todos: [] }))
    const { result, rerender } = renderHook(({ store }) => useTrips(store, clock), { initialProps: { store: first as TextStore } })
    await waitFor(() => expect(result.current.loaded).toBe(true))
    rerender({ store: second })
    await waitFor(() => expect(result.current.data.trips.map((t: Trip) => t.id)).toEqual(['lis', 'snow', 'bath']))
    await waitFor(() => expect(parseJson(second.files.get(DATA_FILE) ?? '').trips).toHaveLength(3))
  })
  it('clear-message', async () => {
    const s = memStore('junk')
    const { result } = renderHook(() => useTrips(s, clock))
    await waitFor(() => expect(result.current.message).toBe(LOAD_FAILED))
    act(() => result.current.clearMessage())
    expect(result.current.message).toBe('')
  })
  it('default-clock', () => {
    expect(systemClock()).toBeInstanceOf(Date)
    expect(Math.abs(systemClock().getTime() - Date.now())).toBeLessThan(1000)
  })
  it('replace-unreadable', async () => {
    const s = memStore('junk')
    const { result } = renderHook(() => useTrips(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => { result.current.run((d: TripData, now: Date) => addTrip(d, 'Lisbon', '2027-01-22', '2027-01-25', now, 'lis')) })
    await waitFor(() => expect(result.current.saveState).toBe('failed'))
    expect(s.files.get(DATA_FILE)).toBe('junk')
    act(() => {
      const runReplacing = result.current.run as (change: Change, replaceUnreadable: boolean) => boolean
      runReplacing((d: TripData, now: Date) => addTrip(d, 'Bath', '2027-02-01', '2027-02-02', now, 'bath'), true)
    })
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(s.files.get(UNREADABLE_FILE)).toBe('junk')
    expect(parseJson(s.files.get(DATA_FILE) ?? '').trips.map((t: Trip) => t.name)).toEqual(expect.arrayContaining(['Lisbon', 'Bath']))
  })
})
