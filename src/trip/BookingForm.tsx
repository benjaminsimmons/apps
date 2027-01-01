import { useState, type FormEvent, type JSX, type KeyboardEvent } from 'react'
import { BOOKING_TITLE_BLANK, blankBooking, type BookingInput } from './bookings.ts'
import { EmailPaste } from './EmailPaste.tsx'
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
  /** True while the phone menu is open over the page, so Tab cannot reach the panel behind it. */
  inert?: boolean
}

export function BookingForm(props: BookingFormProps): JSX.Element {
  const [fields, setFields] = useState<BookingInput>(() => props.booking === null ? blankBooking(props.date) : {
    type: props.booking.type, title: props.booking.title, date: props.booking.date, time: props.booking.time,
    endDate: props.booking.endDate, place: props.booking.place, ref: props.booking.ref, notes: props.booking.notes, booked: props.booking.booked, cost: props.booking.cost,
  })
  const [start] = useState(() => JSON.stringify(fields))
  const set = (key: keyof BookingInput, value: string | boolean | number | undefined) => setFields((f) => ({ ...f, [key]: value }))
  const fill = (found: Partial<BookingInput>) => setFields((f) => ({ ...f, ...found }))
  const [blank, setBlank] = useState(false)
  const close = () => {
    if (JSON.stringify(fields) === start) { props.onClose(); return }
    if (fields.title.trim() === '') { setBlank(true); return }
    if (props.onSave(fields)) props.onClose()
  }
  const shown = blank ? BOOKING_TITLE_BLANK : props.message
  const [deleting, setDeleting] = useState(false)
  
  const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
  
  return (
    <aside className="detail" aria-labelledby="booking-title" inert={props.inert === true} onKeyDown={onKeyDown}>
      <div className="detail-top">
        <div className="booking-head">
          <h2 id="booking-title">{props.booking === null ? 'Add booking' : 'Change booking'}</h2>
          <button type="submit" form="booking-form">Save booking</button>
          <button type="button" className="secondary" onClick={close}>Close</button>
        </div>
        {shown !== '' && <p role="alert" className="message">{shown}</p>}
      </div>
      <EmailPaste readEmail={props.readEmail} onFill={fill} />
      
      <form id="booking-form" className="detail-form" onSubmit={(e: FormEvent) => {
        e.preventDefault()
        if (fields.title.trim() === '') {
          setBlank(true)
          return
        }
        if (props.onSave(fields)) props.onClose()
      }}>
        <div className="field">
          <label htmlFor="booking-type">Type</label>
          <select 
            id="booking-type" 
            value={fields.type}
            onChange={(e) => set('type', e.target.value as BookingInput['type'])}
          >
            {['flight', 'stay', 'train', 'car', 'activity', 'other'].map(type => (
              <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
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
          <label htmlFor="booking-date">{fields.type === 'stay' ? 'Check-in date' : 'Date'}</label>
          <input 
            id="booking-date" 
            type="date"
            min={props.trip.start}
            max={props.trip.end}
            value={fields.date}
            onChange={(e) => set('date', e.target.value)}
          />
        </div>

        {fields.type === 'stay' && (
          <div className="field">
            <label htmlFor="booking-end">Check-out date (if you know it)</label>
            <input
              id="booking-end"
              type="date"
              min={fields.date}
              max={props.trip.end}
              value={fields.endDate ?? ''}
              onChange={(e) => set('endDate', e.target.value)}
            />
          </div>
        )}
        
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
          <label htmlFor="booking-cost">Cost ($, if you know it)</label>
          <input
            id="booking-cost"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={fields.cost ?? ''}
            onChange={(e) => set('cost', e.target.value === '' ? undefined : Number(e.target.value))}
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
          <label htmlFor="booking-booked">Already booked (untick if it is still to book)</label>
        </div>
      </form>
      
      {props.booking !== null && (deleting ? (
        <>
          <p>Delete this booking?</p>
          <button type="button" className="danger" onClick={props.onDelete}>Yes, delete it</button>
          <button type="button" className="secondary" onClick={() => setDeleting(false)}>Keep it</button>
        </>
      ) : (
        <button type="button" className="danger" onClick={() => setDeleting(true)}>Delete booking</button>
      ))}
    </aside>
  )
}
