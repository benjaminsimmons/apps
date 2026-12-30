import { ShareMark, ShareNote } from '../shared/ShareContext.tsx'
import { type JSX, type ReactNode } from 'react'
import { Icon, type IconName } from '../shared/Icon.tsx'
import type { BookingType, DateString, Trip, TripData } from './types.ts'
import { dayLabel } from '../shared/dates.ts'
import { OutsideDates } from './OutsideDates.tsx'
import { dayRuns } from './dayRuns.ts'
import { StayRow } from './StayRow.tsx'
import { staysOn } from './stays.ts'
import {
  countdown,
  dateRange,
  itinerary,
  outsideDates,
  stillToBook,
  tripTodos,
} from './views.ts'

export const TYPE_ICONS: Record<BookingType, IconName> = {
  flight: 'plane',
  stay: 'bed',
  train: 'train',
  car: 'car',
  activity: 'ticket',
  other: 'pin',
}

export interface TripViewProps {
  data: TripData
  trip: Trip
  today: DateString
  /** The booking open in the form, if any. */
  selectedId: string | null
  /** Opens the form for a new booking on that day. */
  onAddBooking: (date: DateString) => void
  onOpenBooking: (id: string) => void
  children?: ReactNode
}

export function TripView(props: TripViewProps): JSX.Element {
  const { data, trip, today, selectedId, onAddBooking, onOpenBooking, children } = props
  
  const firstDay = today >= trip.start ? today : trip.start
  const tripItinerary = itinerary(data, trip)
  const toBook = stillToBook(data, trip.id)
  const toDo = tripTodos(data, trip.id).filter((t) => !t.done).length
  
  return (
    <section className="trip" aria-labelledby="view-title">
      <div className="trip-head">
        <h1 id="view-title">{trip.name}</h1><ShareMark id={trip.id} /><ShareNote of={trip.id} />
        <span className="countdown">{countdown(trip, today)}</span>
        <button type="button" onClick={() => onAddBooking(firstDay)}>
          <Icon name="plus" />
          Add booking
        </button>
      </div>
      
      <p className="dates">{dateRange(trip)}</p>
      
      {toBook.length > 0 && (
        <p className="still-to-book">
          <strong>Still to book:</strong> {toBook.map(b => `${b.title} (${dayLabel(b.date)})`).join(', ')}
        </p>
      )}
      
      {toDo > 0 && (
        <button type="button" className="secondary to-do-link" onClick={() => {
          const title = document.getElementById('todo-title')
          title?.scrollIntoView()
          title?.focus({ preventScroll: true })
        }}>{'To do: ' + toDo + ' left'}</button>
      )}

      <OutsideDates bookings={outsideDates(data, trip)} onOpen={onOpenBooking} />
      <ol className="itinerary">
        {dayRuns(tripItinerary, (date) => staysOn(data, trip.id, date)).map(day => (
          <li key={day.date} className={day.bookings.length === 0 ? 'day free' : 'day'}>
            <h2>{day.label}</h2>
            {day.stays.length > 0 && (
              <ul className="bookings stays">
                {day.stays.map((stay) => (
                  <StayRow key={stay.booking.id} stay={stay} selected={stay.booking.id === selectedId} onOpen={() => onOpenBooking(stay.booking.id)} />
                ))}
              </ul>
            )}
            {day.bookings.length === 0 ? (
              <>
                <p className="empty">{day.stays.length > 0 ? 'Nothing else booked.' : 'Nothing booked.'}</p>
                <button type="button" className="secondary" aria-label={'Add to ' + day.label} onClick={() => onAddBooking(day.date)}>Add</button>
              </>
            ) : (
              <ul className="bookings">
                {day.bookings.map(booking => (
                  <li key={booking.id}>
                    <button 
                      type="button" 
                      className="booking" 
                      aria-current={booking.id === selectedId ? 'true' : undefined}
                      onClick={() => onOpenBooking(booking.id)}
                    >
                      <span className="time">{booking.time === '' ? 'Any time' : booking.time}</span>
                      <Icon name={TYPE_ICONS[booking.type]} />
                      <span className="title">{booking.title}</span><ShareMark id={booking.id} />
                      {(booking.ref !== '' || !booking.booked) && (
                        <span className="booking-more">
                          {booking.ref !== '' && <span className="ref">{booking.ref}</span>}
                          {!booking.booked && <span className="to-book">To book</span>}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      
      {children}
    </section>
  )
}
