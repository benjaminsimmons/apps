// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addBooking, blankBooking, updateBooking } from '../src/trip/bookings.ts'
import { BUDGET_BAD, COST_BAD, budgetText, money, setBudget, tripCosts } from '../src/trip/costs.ts'
import { parseBookingReply } from '../src/trip/emailRead.ts'
import { exportJson, parseJson } from '../src/trip/transfer.ts'
import { TripBudget } from '../src/trip/TripBudget.tsx'
import { NO_TRIP, updateTrip } from '../src/trip/trips.ts'
import { emptyTrips } from '../src/trip/types.ts'
import { outsideDates } from '../src/trip/views.ts'
import { NOW, sampleBooking, sampleTrip } from './trip-fixtures.ts'

afterEach(cleanup)
const data = { ...emptyTrips(), trips: [sampleTrip('lis')], bookings: [
  sampleBooking('a', 'lis', { cost: 0.1 }), sampleBooking('b', 'lis', { cost: 0.2 }), sampleBooking('c', 'lis'),
  sampleBooking('gone', 'lis', { cost: 99, deleted: true }), sampleBooking('other', 'rome', { cost: 99 }),
] }
const input = { ...blankBooking('2027-01-22'), title: 'Museum' }

describe('trip costs', () => {
  it('counts bookings outside the dates, which are listed to be fixed', () => {
    const shorter = updateTrip(data, 'lis', 'Lisbon', '2027-02-01', '2027-02-02', NOW)
    expect(outsideDates(shorter, shorter.trips[0]).map((b) => b.id)).toEqual(['a', 'b', 'c'])
    expect(outsideDates(data, data.trips[0])).toEqual([])
    const late = { ...data, bookings: [sampleBooking('s', 'lis', { type: 'stay', endDate: '2027-01-30' })] }
    expect(outsideDates(late, late.trips[0])).toHaveLength(1)
  })
  it('adds up the trip\'s own live bookings to the cent', () => {
    expect(tripCosts(data, 'lis')).toEqual({ total: 0.3, priced: 2, unpriced: 1, budget: null })
  })
  it('says what is left, or how far over', () => {
    const costs = (total: number, budget: number | null) => budgetText({ total, budget, priced: 1, unpriced: 0 })
    expect(costs(400, null)).toBe('$400 so far.')
    expect(costs(400, 3000)).toBe('$400 of $3,000, so $2,600 is left.')
    expect(costs(3000.5, 3000)).toBe('$3,000.50 of $3,000, so $0.50 over budget.')
    expect(costs(3000, 3000)).toBe('$3,000 of $3,000, so $0 is left.')
    expect(money(89.5)).toBe('$89.50')
  })
  it('sets and takes off a budget, and keeps it when the trip is renamed', () => {
    const set = setBudget(data, 'lis', 3000, NOW)
    expect(set.trips[0].budget).toBe(3000)
    expect(updateTrip(set, 'lis', 'Porto', '2027-01-22', '2027-01-25', NOW).trips[0].budget).toBe(3000)
    expect(setBudget(set, 'lis', null, NOW).trips[0]).not.toHaveProperty('budget')
    for (const bad of [-1, NaN, 1.234]) expect(() => setBudget(data, 'lis', bad, NOW)).toThrow(BUDGET_BAD)
    expect(() => setBudget(data, 'none', 1, NOW)).toThrow(NO_TRIP)
  })
  it('keeps a booking\'s cost, takes a cleared one off, and refuses one that is not money', () => {
    expect(addBooking(data, 'lis', { ...input, cost: 25 }, NOW, 'n').bookings.at(-1)?.cost).toBe(25)
    expect(addBooking(data, 'lis', { ...input, cost: 0 }, NOW, 'n').bookings.at(-1)?.cost).toBe(0)
    expect(updateBooking(data, 'a', input, NOW).bookings[0]).not.toHaveProperty('cost')
    expect(() => addBooking(data, 'lis', { ...input, cost: -5 }, NOW, 'n')).toThrow(COST_BAD)
  })
  it('is in a backup and read from an email', () => {
    expect(parseJson(exportJson(setBudget(data, 'lis', 50, NOW)))).toMatchObject({ trips: [{ budget: 50 }], bookings: [{ cost: 0.1 }, {}, {}, {}, {}] })
    expect(() => parseJson(exportJson(data).replace('"cost": 0.1', '"cost": "ten"'))).toThrow()
    expect(parseBookingReply('{"cost": 120.5}')).toEqual({ cost: 120.5 })
    expect(parseBookingReply('{"cost": "120"}')).toBeNull()
  })
  it('shows the total and saves a budget', () => {
    const onSave = vi.fn(() => true)
    render(<TripBudget costs={{ total: 400, priced: 1, unpriced: 2, budget: null }} onSave={onSave} />)
    expect(screen.getByText('$400 so far.')).toBeTruthy()
    expect(screen.getByText('2 bookings have no cost yet.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Budget for the trip ($)'), { target: { value: '3000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save budget' }))
    expect(onSave).toHaveBeenLastCalledWith(3000)
    fireEvent.change(screen.getByLabelText('Budget for the trip ($)'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save budget' }))
    expect(onSave).toHaveBeenLastCalledWith(null)
  })
})
