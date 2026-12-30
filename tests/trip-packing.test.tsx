// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addPacking, copyPacking, PACKING_BLANK, packingList, packingSources } from '../src/trip/packing.ts'
import { PackingList } from '../src/trip/PackingList.tsx'
import { exportJson, parseJson } from '../src/trip/transfer.ts'
import { deleteTrip, NO_TRIP, toggleTodo } from '../src/trip/trips.ts'
import { emptyTrips, type Todo } from '../src/trip/types.ts'
import { tripTodos } from '../src/trip/views.ts'
import { NOW, sampleTrip } from './trip-fixtures.ts'

afterEach(cleanup)
const item = (id: string, tripId: string, title: string, extra: Partial<Todo> = {}): Todo => ({ id, tripId, title, done: false, packing: true, updatedAt: NOW.toISOString(), ...extra })
const lis = sampleTrip('lis')
const rome = { ...sampleTrip('rome'), name: 'Rome', start: '2026-05-01', end: '2026-05-04' }
const oslo = { ...sampleTrip('oslo'), name: 'Oslo', start: '2026-09-01', end: '2026-09-04' }
const data = { ...emptyTrips(), trips: [lis, rome, oslo], todos: [
  item('l1', 'lis', 'Passport'), item('l2', 'lis', 'Order euros', { packing: undefined }),
  item('r1', 'rome', 'passport '), item('r2', 'rome', 'Sun hat', { done: true }), item('r3', 'rome', 'Sun Hat'), item('r4', 'rome', 'Old map', { deleted: true }), item('r5', 'rome', 'Book tour', { packing: undefined }),
  item('o1', 'oslo', 'Gloves'), item('o2', 'oslo', 'Scarf'),
] }
const ids = () => { let n = 0; return () => 'new' + ++n }
const titles = (d: typeof data, id = 'lis') => packingList(d, id).map((t) => t.title)

describe('the packing list', () => {
  it('is kept apart from the to-dos, with packed things last', () => {
    expect(titles(data)).toEqual(['Passport'])
    expect(tripTodos(data, 'lis').map((t) => t.title)).toEqual(['Order euros'])
    expect(packingList(toggleTodo(data, 'o1', NOW), 'oslo').map((t) => t.title)).toEqual(['Scarf', 'Gloves'])
  })
  it('adds a thing, and refuses a blank one or a missing trip', () => {
    expect(titles({ ...data, ...addPacking(data, 'lis', ' Charger ', NOW, ids()) })).toEqual(['Passport', 'Charger'])
    expect(() => addPacking(data, 'lis', ' ', NOW, ids())).toThrow(PACKING_BLANK)
    expect(() => addPacking(data, 'none', 'Hat', NOW, ids())).toThrow(NO_TRIP)
  })
  it('offers other trips with something new, the latest first', () => {
    expect(packingSources(data, 'lis').map((s) => [s.trip.name, s.count])).toEqual([['Oslo', 2], ['Rome', 1]])
    expect(packingSources(deleteTrip(data, 'oslo', NOW), 'lis').map((s) => s.trip.name)).toEqual(['Rome'])
  })
  it('copies only what is missing, once and not ticked, and leaves the other trip alone', () => {
    const after = copyPacking(data, 'lis', 'rome', NOW, ids())
    expect(packingList(after, 'lis').map((t) => [t.title, t.done])).toEqual([['Passport', false], ['Sun hat', false]])
    expect(after.todos.slice(0, data.todos.length)).toEqual(data.todos)
    expect(packingSources(after, 'lis').map((s) => s.trip.name)).toEqual(['Oslo'])
  })
  it('is in a backup, and a wrong kind of value is refused', () => {
    expect(parseJson(exportJson(data)).todos[0].packing).toBe(true)
    expect(() => parseJson(exportJson(data).replace('"packing": true', '"packing": "yes"'))).toThrow()
  })
  it('copies from the trip picked, and hides the choice when there is none', () => {
    const onCopy = vi.fn()
    const props = { items: packingList(data, 'lis'), onAdd: () => true, onCopy, onToggle: vi.fn(), onDelete: vi.fn() }
    const { rerender } = render(<PackingList {...props} sources={packingSources(data, 'lis')} />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    expect(onCopy).toHaveBeenLastCalledWith('oslo')
    fireEvent.change(screen.getByLabelText('Copy from another trip'), { target: { value: 'rome' } })
    expect(screen.getByRole('option', { name: 'Rome (1 thing)' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    expect(onCopy).toHaveBeenLastCalledWith('rome')
    expect(screen.getByRole('status').textContent).toBe('Added 1 thing from Rome.')
    expect(document.activeElement?.textContent).toBe('Packing list')
    rerender(<PackingList {...props} sources={[]} />)
    expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull()
  })
})
