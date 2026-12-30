import { useState } from 'react'
import type { JSX } from 'react'
import type { Trip } from './types.ts'
import { TripForm } from './TripForm.tsx'

export interface TripToolsProps {
  trip: Trip
  onSave: (name: string, start: string, end: string) => boolean
  onDelete: () => void
}

export function TripTools(props: TripToolsProps): JSX.Element {
  const [saved, setSaved] = useState(false)
  const [confirming, setConfirming] = useState(false)

  return (
    <details className="list-tools">
      <summary>Trip options</summary>
      <TripForm 
        idPrefix="edit-trip" 
        name={props.trip.name} 
        start={props.trip.start} 
        end={props.trip.end} 
        submitLabel="Save trip"
        onSave={(name, start, end) => { 
          const ok = props.onSave(name, start, end); 
          setSaved(ok); 
          return ok 
        }} 
      />
      {saved && <p role="status">Trip saved.</p>}
      <div className="list-delete">
        {confirming ? (
          <>
            <p>Delete this trip? Its bookings, to-dos and packing list go too.</p>
            <button type="button" className="danger" onClick={props.onDelete}>Yes, delete this trip</button>
            <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete trip</button>
        )}
      </div>
    </details>
  )
}
