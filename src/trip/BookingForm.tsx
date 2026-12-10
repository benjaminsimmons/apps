import { useState, type FormEvent, type JSX, type KeyboardEvent } from 'react'
import { blankBooking } from './bookings.ts'
import { EmailPaste } from './EmailPaste.tsx'
import type { BookingInput } from './bookings.ts'
import type { Booking, DateString, Trip } from './types.ts'

export interface BookingFormProps {
  trip: Trip
  /** The booking being changed, or null for a new one. */
  booking: Booking | null
  /** The day a new booking starts on. */
  date: DateString
  readEmail: ((email: string) => Promise<Partial<BookingInput>>) | null
  /** True when the booking was saved. */
  onSave: (input: BookingInput) => boolean
  onDelete: () => void
  onClose: () => void
  /** The app's message, such as why a save failed, shown inside the form so it is seen on a phone. '' when none. */
  message: string
}

export function BookingForm(props: BookingFormProps): JSX.Element {
  const [fields, setFields] = useState<BookingInput>(() => props.booking === null ? blankBooking(props.date) : {
    type: props.booking.type, title: props.booking.title, date: props.booking.date, time: props.booking.time,
    place: props.booking.place, ref: props.booking.ref, notes: props.booking.notes, booked: props.booking.booked,
  })
  const [start] = useState(() => JSON.stringify(fields))
  const [deleting, setDeleting] = useState(false)
  
  const set = (key: keyof BookingInput, value: string | boolean) => setFields((f) => ({ ...f, [key]: value }))
  const fill = (found: Partial<BookingInput>) => setFields((f) => ({ ...f, ...found }))
  
  const close = () => {
    if (JSON.stringify(fields) === start || fields.title.trim() === '') { 
      props.onClose(); 
      return 
    }
    if (props.onSave(fields)) props.onClose()
  }
  
  const onKeyDown = (event: KeyboardEvent) => { 
    if (event.key === 'Escape') close() 
  }
  
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    props.onSave(fields)
  }
  
  const handleDelete = () => {
    if (deleting) {
      props.onDelete()
    } else {
      setDeleting(true)
    }
  }
  
  return (
    <aside className="detail" aria-labelledby="booking-title" onKeyDown={onKeyDown}>
      <h2 id="booking-title">
        {props.booking === null ? 'Add booking' : 'Change booking'}
      </h2>
      
      {props.message !== '' && (
        <p role="alert" className="message">
          {props.message}
        </p>
      )}
      
      <EmailPaste readEmail={props.readEmail} onFill={fill} />
      
      <form className="detail-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="booking-type">Type</label>
          <select 
            id="booking-type"
            value={fields.type}
            onChange={(e) => set('type', e.target.value as BookingInput['type'])}
          >
            {['flight', 'stay', 'train', 'car', 'activity', 'other'].map(type => (
              <option key={type} value={type}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>
        </div>
        
        <div className="field">
          <label htmlFor="booking-title-input">Title</label>
          <input 
            id="booking-title-input" 
            type="text" 
            autoComplete="off"
            value={fields.title}
            onChange={(e) => set('title', e.target.value)}
          />
        </div>
        
        <div className="field">
          <label htmlFor="booking-date">Date</label>
          <input 
            id="booking-date" 
            type="date"
            min={props.trip.start}
            max={props.trip.end}
            value={fields.date}
            onChange={(e) => set('date', e.target.value)}
          />
        </div>
        
        <div className="field">
          <label htmlFor="booking-time">Time</label>
          <input 
            id="booking-time" 
            type="time"
            value={fields.time}
            onChange={(e) => set('time', e.target.value)}
          />
        </div>
        
        <div className="field">
          <label htmlFor="booking-place">Place</label>
          <input 
            id="booking-place" 
            type="text"
            value={fields.place}
            onChange={(e) => set('place', e.target.value)}
          />
        </div>
        
        <div className="field">
          <label htmlFor="booking-ref">Booking reference</label>
          <input 
            id="booking-ref" 
            type="text" 
            autoComplete="off"
            value={fields.ref}
            onChange={(e) => set('ref', e.target.value)}
          />
        </div>
        
        <div className="field">
          <label htmlFor="booking-notes">Notes</label>
          <textarea 
            id="booking-notes"
            value={fields.notes}
            onChange={(e) => set('notes', e.target.value)}
          />
        </div>
        
        <div className="check">
          <input 
            type="checkbox" 
            id="booking-booked"
            checked={fields.booked}
            onChange={(e) => set('booked', e.target.checked)}
          />
          <label htmlFor="booking-booked">
            Already booked (untick if it is still to book)
          </label>
        </div>
        
        <button type="submit">Save booking</button>
      </form>
      
      {props.booking !== null && (
        <>
          {deleting ? (
            <>
              <p>Delete this booking?</p>
              <button type="button" className="danger" onClick={handleDelete}>
                Yes, delete it
              </button>
              <button type="button" className="secondary" onClick={() => setDeleting(false)}>
                Keep it
              </button>
            </>
          ) : (
            <button 
              type="button" 
              className="danger"
              onClick={handleDelete}
            >
              Delete booking
            </button>
          )}
        </>
      )}
      
      <button 
        type="button" 
        className="secondary"
        onClick={close}
      >
        Close
      </button>
    </aside>
  )
}
