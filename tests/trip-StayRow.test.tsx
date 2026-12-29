// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { BookingForm } from '../src/trip/BookingForm.tsx'
import { TripView } from '../src/trip/TripView.tsx'
import { emptyTrips } from '../src/trip/types.ts'
import { sampleBooking, sampleTrip } from './trip-fixtures.ts'

afterEach(cleanup)
const trip = sampleTrip('lis')
const hotel = sampleBooking('h', 'lis', { type: 'stay', title: 'Casa Alfama', endDate: '2027-01-24', booked: false })

it('shows a stay on the days it covers, and opens it', () => {
  const onOpenBooking = vi.fn()
  render(<TripView data={{ ...emptyTrips(), trips: [trip], bookings: [hotel] }} trip={trip} today="2027-01-01" selectedId={null} onAddBooking={vi.fn()} onOpenBooking={onOpenBooking} />)
  const day = (name: string) => within(screen.getByRole('heading', { name }).closest('li') as HTMLElement)
  expect(day('Sat 23 Jan').getByText('Nothing else booked.')).toBeTruthy()
  fireEvent.click(day('Sat 23 Jan').getByRole('button', { name: /Staying.*Casa Alfama.*To book/ }))
  expect(onOpenBooking).toHaveBeenCalledWith('h')
  expect(day('Sun 24 Jan').getByRole('button', { name: /Check out.*Casa Alfama/ })).toBeTruthy()
  expect(day('Mon 25 Jan').getByText('Nothing booked.')).toBeTruthy()
})
it('asks for a check-out date only for a stay', () => {
  const onSave = vi.fn(() => true)
  render(<BookingForm trip={trip} booking={null} date="2027-01-22" readEmail={null} onSave={onSave} onDelete={vi.fn()} onClose={vi.fn()} message="" />)
  expect(screen.queryByLabelText(/Check-out date/)).toBeNull()
  fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'stay' } })
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Hotel' } })
  expect(screen.getByLabelText('Check-in date')).toBeTruthy()
  fireEvent.change(screen.getByLabelText(/Check-out date/), { target: { value: '2027-01-24' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save booking' }))
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ type: 'stay', date: '2027-01-22', endDate: '2027-01-24' }))
})
