import type { JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import type { Booking } from './types.ts'

/** Bookings left outside the trip when its dates were changed, which are on none of its days. */
export function OutsideDates({ bookings, onOpen }: { bookings: Booking[]; onOpen: (id: string) => void }): JSX.Element | null {
  if (bookings.length === 0) return null
  return (
    <section className="outside" aria-labelledby="outside-title">
      <h2 id="outside-title">Outside the trip's dates</h2>
      <p className="hint">Open each one to change its dates or delete it, or change the trip's dates.</p>
      <ul className="bookings">
        {bookings.map((b) => (
          <li key={b.id}>
            <button type="button" className="booking" onClick={() => onOpen(b.id)}>
              <span className="time">{dayLabel(b.date)}</span>
              <span className="title">{b.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
