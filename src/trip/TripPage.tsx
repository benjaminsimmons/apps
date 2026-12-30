import type { JSX } from 'react'
import type { Trip, TripData } from './types.ts'
import type { TripActions } from './actions.ts'
import { tripTodos } from './views.ts'
import { TripBudget } from './TripBudget.tsx'
import { tripCosts } from './costs.ts'
import { TripView } from './TripView.tsx'
import { TripTools } from './TripTools.tsx'
import { TodoList } from './TodoList.tsx'

export interface TripPageProps {
  data: TripData
  /** The trip to show, or null when the address names one that is not there. */
  trip: Trip | null
  today: string
  actions: TripActions
  /** The booking open in the form, or null. */
  selectedId: string | null
  /** Opens the booking form: `booking` is a booking's id, or `new` with a `date`. */
  onForm: (params: Record<string, string>) => void
  /** Called after the trip is deleted. */
  onDeleted: () => void
}

/** One trip: its days, its options and its to-do list. */
export function TripPage(props: TripPageProps): JSX.Element {
  const { data, trip, actions } = props
  if (trip === null) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Trip not found</h1>
        <p>This trip no longer exists.</p>
      </section>
    )
  }
  return (
    <TripView data={data} trip={trip} today={props.today} selectedId={props.selectedId}
      onAddBooking={(date) => props.onForm({ booking: 'new', date })} onOpenBooking={(id) => props.onForm({ booking: id })}>
      <TripTools key={trip.id} trip={trip} onSave={(name, start, end) => actions.updateTrip(trip.id, name, start, end)}
        onDelete={() => { if (actions.deleteTrip(trip.id)) props.onDeleted() }} />
      <TripBudget key={trip.id + '-costs'} costs={tripCosts(data, trip.id)} onSave={(budget) => actions.setBudget(trip.id, budget)} />
      <TodoList todos={tripTodos(data, trip.id)} onAdd={(title) => actions.addTodo(trip.id, title)}
        onToggle={(id) => { actions.toggleTodo(id) }} onDelete={(id) => { actions.deleteTodo(id) }} />
    </TripView>
  )
}
