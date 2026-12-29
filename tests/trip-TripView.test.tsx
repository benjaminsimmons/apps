// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TYPE_ICONS, TripView, type TripViewProps } from '../src/trip/TripView.tsx'
import { sampleData } from './trip-fixtures.ts'

const data = sampleData()
const props = (extra: Partial<TripViewProps> = {}): TripViewProps => ({
  data, trip: data.trips[0], today: '2027-01-10', selectedId: null, onAddBooking: vi.fn(), onOpenBooking: vi.fn(), ...extra,
})

describe('TripView', () => {
  it('icons', () => {
    expect(TYPE_ICONS).toEqual({ flight: 'plane', stay: 'bed', train: 'train', car: 'car', activity: 'ticket', other: 'pin' })
  })
  it('section', () => {
    const { container } = render(<TripView {...props()} />)
    expect(container.querySelector('section.trip')?.getAttribute('aria-labelledby')).toBe('view-title')
  })
  it('head', async () => {
    const p = props()
    const { container, rerender } = render(<TripView {...p} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Lisbon')
    expect(container.querySelector('.trip-head .countdown')?.textContent).toBe('12 days to go')
    const add = screen.getByRole('button', { name: 'Add booking' })
    expect(add.querySelector('svg')).toBeTruthy()
    await userEvent.click(add)
    expect(p.onAddBooking).toHaveBeenLastCalledWith('2027-01-22')
    rerender(<TripView {...p} today="2027-01-24" />)
    expect(container.querySelector('.countdown')?.textContent).toBe('Under way')
    await userEvent.click(screen.getByRole('button', { name: 'Add booking' }))
    expect(p.onAddBooking).toHaveBeenLastCalledWith('2027-01-24')
  })
  it('dates', () => {
    const { container } = render(<TripView {...props()} />)
    expect(container.querySelector('p.dates')?.textContent).toBe('Fri 22 Jan to Mon 25 Jan 2027 · 4 days')
  })
  it('still-to-book', () => {
    const { container, rerender } = render(<TripView {...props()} />)
    expect(container.querySelector('p.still-to-book')?.textContent).toBe('Still to book: Hotel for the last night (Sun 24 Jan)')
    expect(container.querySelector('p.still-to-book strong')?.textContent).toBe('Still to book:')
    rerender(<TripView {...props({ trip: data.trips[1] })} />)
    expect(container.querySelector('p.still-to-book')).toBeNull()
  })
  it('itinerary', async () => {
    const p = props({ selectedId: 'b2' })
    const { container } = render(<TripView {...p} />)
    const days = container.querySelectorAll('ol.itinerary > li.day')
    expect(Array.from(days).map((d) => d.querySelector('h2')?.textContent)).toEqual(['Fri 22 Jan', 'Sat 23 Jan', 'Sun 24 Jan', 'Mon 25 Jan'])
    expect(days[3].querySelector('p.empty')?.textContent).toBe('Nothing booked.')
    expect(days[0].querySelectorAll('ul.bookings > li > button.booking')).toHaveLength(2)
    expect(days[0].querySelector('[aria-current="true"] .title')?.textContent).toBe('Casa Alfama')
    expect(container.querySelectorAll('[aria-current]')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: /Tram 28 tour/ }))
    expect(p.onOpenBooking).toHaveBeenCalledWith('b3')
  })
  it('booking-row', () => {
    const { container } = render(<TripView {...props()} />)
    const rows = Array.from(container.querySelectorAll('button.booking'))
    expect(Array.from(rows[0].children).map((e) => e.getAttribute('class'))).toEqual(['time', 'icon', 'title', 'booking-more'])
    expect(rows[0].querySelector('.booking-more > .ref')?.textContent).toBe('ABC123')
    expect(rows[0].textContent).toBe('07:40Flight to LisbonABC123')
    expect(rows[0].querySelector('path')?.getAttribute('d')).toBe('M2 16l20-6-20-6 3 6-3 6z')
    const late = rows.find((r) => r.textContent?.includes('Hotel for the last night'))
    expect(Array.from(late?.children ?? []).map((e) => e.getAttribute('class'))).toEqual(['time', 'icon', 'title', 'booking-more'])
    expect(container.querySelectorAll('.booking-more:empty'), 'no empty line under a title').toHaveLength(0)
    expect(late?.querySelector('.time')?.textContent).toBe('Any time')
    expect(late?.querySelector('.to-book')?.textContent).toBe('To book')
  })
  it('children', () => {
    const { container } = render(<TripView {...props()}><p id="kids">Options</p></TripView>)
    expect(container.querySelector('ol.itinerary + p#kids')).toBeTruthy()
  })
})
