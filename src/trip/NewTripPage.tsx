import type { JSX } from 'react'
import type { TripActions } from './actions.ts'
import { TripForm } from './TripForm.tsx'

export interface NewTripPageProps {
  /** True when there are no trips yet, which shows the welcome. */
  first: boolean
  actions: TripActions
  /** Called with the new trip's id. */
  onMade: (id: string) => void
}

/** The page that makes a trip. */
export function NewTripPage(props: NewTripPageProps): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">New trip</h1>
      <p>{props.first ? 'Welcome. Make your first trip: give it a name and pick its first and last day.' : 'Give the trip a name and pick its first and last day.'}</p>
      <TripForm idPrefix="new-trip" name="" start="" end="" submitLabel="Make trip" onSave={(name, start, end) => {
        const id = props.actions.addTrip(name, start, end)
        if (id !== null) props.onMade(id)
        return id !== null
      }} />
      <p>New here? <a href="#/trip/guide">Read the guide</a>.</p>
    </section>
  )
}
