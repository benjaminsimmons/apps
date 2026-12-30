import { describe, expect, it } from 'vitest'
import { tripContext } from '../src/trip/aiContext.ts'
import { emptyTrips } from '../src/trip/types.ts'
import { sampleData } from './trip-fixtures.ts'

describe('trip aiContext', () => {
  it('parts: live trips, bookings and to-dos', () => {
    const data = sampleData()
    data.trips[1] = { ...data.trips[1], deleted: true }
    data.bookings[0] = { ...data.bookings[0], deleted: true }
    const parts = tripContext(data)
    expect(parts.map((p: { label: string }) => p.label)).toEqual(['My trips', 'Bookings', 'To-dos and packing lists'])
    expect((JSON.parse(parts[0].text) as { id: string }[]).map((t) => t.id)).toEqual(['lis'])
    expect((JSON.parse(parts[1].text) as { id: string }[]).map((b) => b.id)).toEqual(data.bookings.slice(1).map((b) => b.id))
    expect(JSON.parse(parts[2].text)).toEqual(data.todos.filter((t) => t.deleted !== true))
  })
  it('empty: nothing to share gives blank texts', () => {
    expect(tripContext(emptyTrips()).map((p: { text: string }) => p.text)).toEqual(['', '', ''])
  })
})
