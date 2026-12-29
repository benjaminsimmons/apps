import type { JSX } from 'react'
import { Icon } from '../shared/Icon.tsx'
import type { StayOnDay } from './stays.ts'

/** One stay on a day after its check-in: "Staying", or "Check out" on its last day. Tapping it opens the booking. */
export function StayRow(props: { stay: StayOnDay; selected: boolean; onOpen: () => void }): JSX.Element {
  const { booking, leaving } = props.stay
  return (
    <li>
      <button type="button" className="booking" aria-current={props.selected ? 'true' : undefined} onClick={props.onOpen}>
        <span className="time">{leaving ? 'Check out' : 'Staying'}</span>
        <Icon name="bed" />
        <span className="title">{booking.title}</span>
        {!booking.booked && <span className="booking-more"><span className="to-book">To book</span></span>}
      </button>
    </li>
  )
}
