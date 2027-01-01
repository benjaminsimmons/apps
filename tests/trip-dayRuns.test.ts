import { expect, it } from 'vitest'
import { dayRuns } from '../src/trip/dayRuns.ts'
import type { Day } from '../src/trip/views.ts'

const day = (label: string, booked = false): Day => ({ date: '2027-01-' + label, label, bookings: booked ? [{ id: label } as Day['bookings'][number]] : [] })
const labels = (days: Day[]) => dayRuns(days).map((r) => r.label)

it('joins empty days in a row, and keeps each booked day by itself', () => {
  expect(labels([day('01', true), day('02'), day('03'), day('04'), day('05', true), day('06', true), day('07')])).toEqual(['01', '02 to 04', '05', '06', '07'])
  expect(dayRuns([day('01'), day('02')])).toEqual([{ date: '2027-01-01', label: '01 to 02', bookings: [], stays: [] }])
  expect(labels([])).toEqual([])
})
it('does not change the days it is given', () => {
  const days = [day('01'), day('02')]
  dayRuns(days)
  expect(days[0].label).toBe('01')
})
