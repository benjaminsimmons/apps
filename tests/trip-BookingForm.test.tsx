// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BookingForm, type BookingFormProps } from '../src/trip/BookingForm.tsx'
import type { BookingInput } from '../src/trip/bookings.ts'
import { sampleBooking, sampleTrip } from './trip-fixtures.ts'

const props = (extra: Partial<BookingFormProps> = {}): BookingFormProps => ({
  trip: sampleTrip('lis'), booking: null, date: '2027-01-23', readEmail: null,
  onSave: vi.fn(() => true), onDelete: vi.fn(), onClose: vi.fn(), message: '', ...extra,
})
const value = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value
const existing = sampleBooking('b1', 'lis', { notes: 'Window seat' })

describe('BookingForm', () => {
  it('inert', () => {
    const { container, rerender } = render(<BookingForm {...props()} />)
    expect(container.querySelector('aside.detail')?.hasAttribute('inert')).toBe(false)
    rerender(<BookingForm {...props({ inert: true })} />)
    expect(container.querySelector('aside.detail')?.hasAttribute('inert')).toBe(true)
  })
  it('panel', () => {
    const { container, unmount } = render(<BookingForm {...props()} />)
    expect(container.querySelector('aside.detail')?.getAttribute('aria-labelledby')).toBe('booking-title')
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Add booking')
    expect(container.querySelector('aside.detail > details.email-paste')).toBeTruthy()
    unmount()
    render(<BookingForm {...props({ booking: existing })} />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Change booking')
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('message', () => {
    const { container } = render(<BookingForm {...props({ message: 'Give the booking a title.' })} />)
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toBe('Give the booking a title.')
    expect(alert.className).toBe('message')
    expect(container.querySelector('.detail-top:has(p.message) + details.email-paste')).toBeTruthy()
  })
  it('fields', () => {
    const { container } = render(<BookingForm {...props({ booking: existing })} />)
    const type = screen.getByLabelText('Type') as HTMLSelectElement
    expect(Array.from(type.options).map((o) => [o.value, o.textContent])).toEqual([
      ['flight', 'Flight'], ['stay', 'Stay'], ['train', 'Train'], ['car', 'Car'], ['activity', 'Activity'], ['other', 'Other']])
    expect(type.value).toBe('flight')
    expect(value('Title')).toBe('Flight to Lisbon')
    const date = screen.getByLabelText('Date') as HTMLInputElement
    expect([date.type, date.value, date.min, date.max]).toEqual(['date', '2027-01-22', '2027-01-22', '2027-01-25'])
    expect((screen.getByLabelText('Time') as HTMLInputElement).type).toBe('time')
    expect([value('Time'), value('Place'), value('Booking reference'), value('Notes')]).toEqual(['07:40', 'Heathrow', 'ABC123', 'Window seat'])
    expect(container.querySelectorAll('form.detail-form div.field')).toHaveLength(8)
    expect(container.querySelector('[required]')).toBeNull()
  })
  it('booked', () => {
    const { container } = render(<BookingForm {...props()} />)
    const box = screen.getByLabelText('Already booked (untick if it is still to book)') as HTMLInputElement
    expect(box.checked).toBe(true)
    expect(container.querySelector('div.check > #booking-booked')).toBeTruthy()
    expect(value('Date')).toBe('2027-01-23')
    expect(value('Title')).toBe('')
  })
  it('fill', async () => {
    const readEmail = vi.fn(async (): Promise<Partial<BookingInput>> => ({ type: 'train', title: 'Train to Sintra', time: '09:15' }))
    render(<BookingForm {...props({ readEmail })} />)
    await userEvent.type(screen.getByLabelText('Place'), 'Rossio')
    await userEvent.type(screen.getByLabelText('Booking confirmation email'), 'Your train to Sintra leaves at 09:15')
    await userEvent.click(screen.getByRole('button', { name: 'Read the email' }))
    await screen.findByText('Filled in from the email. Check each box before you save.')
    expect([value('Type'), value('Title'), value('Time'), value('Place'), value('Date')]).toEqual(['train', 'Train to Sintra', '09:15', 'Rossio', '2027-01-23'])
  })
  it('save', async () => {
    const p = props()
    render(<BookingForm {...p} />)
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'activity' } })
    await userEvent.type(screen.getByLabelText('Title'), 'Fado night')
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '21:00' } })
    await userEvent.click(screen.getByLabelText('Already booked (untick if it is still to book)'))
    await userEvent.click(screen.getByRole('button', { name: 'Save booking' }))
    expect(p.onSave).toHaveBeenCalledWith({ type: 'activity', title: 'Fado night', date: '2027-01-23', time: '21:00', place: '', ref: '', notes: '', booked: false })
  })
  it('buttons', async () => {
    const p = props({ booking: existing })
    const { unmount } = render(<BookingForm {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete booking' }))
    expect(p.onDelete).not.toHaveBeenCalled()
    expect(screen.getByText('Delete this booking?')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete booking' }))
    expect(screen.getByRole('button', { name: 'Yes, delete it' }).className).toBe('danger')
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }))
    expect(p.onDelete).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Close' }).className).toBe('secondary')
    unmount()
    render(<BookingForm {...props()} />)
    expect(screen.queryByRole('button', { name: 'Delete booking' })).toBeNull()
  })
  it('close-saves', async () => {
    const p = props({ booking: existing })
    const r = render(<BookingForm {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(p.onSave).not.toHaveBeenCalled()
    expect(p.onClose).toHaveBeenCalledTimes(1)
    await userEvent.type(screen.getByLabelText('Notes'), ', aisle')
    await userEvent.keyboard('{Escape}')
    expect(p.onSave).toHaveBeenCalledWith(expect.objectContaining({ notes: 'Window seat, aisle' }))
    expect(p.onClose).toHaveBeenCalledTimes(2)
    r.unmount()
    const fresh = props({ onSave: vi.fn(() => false) })
    render(<BookingForm {...fresh} />)
    await userEvent.type(screen.getByLabelText('Place'), 'Somewhere')
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(fresh.onSave).not.toHaveBeenCalled()
    expect(fresh.onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toBe('Give the booking a title.')
  })
  it('close-top', () => {
    const { container } = render(<BookingForm {...props({ booking: existing })} />)
    const buttons = container.querySelectorAll('aside.detail button')
    expect([...buttons].slice(0, 2).map((b) => b.textContent), 'both stay in view at the top').toEqual(['Save booking', 'Close'])
    expect(container.querySelectorAll('.detail-top button')).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(1)
  })
  it('close-blank', async () => {
    const p = props({ booking: existing })
    render(<BookingForm {...p} />)
    await userEvent.clear(screen.getByLabelText('Title'))
    await userEvent.type(screen.getByLabelText('Notes'), ', aisle')
    await userEvent.keyboard('{Escape}')
    expect(p.onSave).not.toHaveBeenCalled()
    expect(p.onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toBe('Give the booking a title.')
    expect(value('Notes')).toBe('Window seat, aisle')
  })
})
