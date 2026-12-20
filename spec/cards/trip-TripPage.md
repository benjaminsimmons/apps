# trip TripPage.tsx

**File:** `src/trip/TripPage.tsx`
**Tests:** `tests/trip-TripPage.test.tsx`
**Depends on:** `src/trip/types.ts`, `src/trip/actions.ts`, `src/trip/views.ts`, `src/trip/TripView.tsx`, `src/trip/TripTools.tsx`, `src/trip/TodoList.tsx`

## Purpose
Trip planner's page for one trip: it joins `TripView`, the trip's options and its to-do list to the data and the actions.

## Interface
```ts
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

export function TripPage(props: TripPageProps): JSX.Element
```

## Rules
- **missing**: with `trip` null it shows `Trip not found` as the page title and `This trip no longer exists.`
- **form**: adding a booking on a day calls `onForm({ booking: 'new', date })`, and opening one calls `onForm({ booking: id })`.
- **todos**: the to-do list shows `tripTodos(data, trip.id)`, and adds, ticks and deletes through the actions.
- **delete**: `TripTools` has `key={trip.id}`, so its boxes start again for another trip. `onDeleted` is called only when `actions.deleteTrip` returns true.

## Out of scope
The address and the booking form, which are in `TripApp.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { Trip, TripData } from './types.ts'
import type { TripActions } from './actions.ts'
import { tripTodos } from './views.ts'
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
      <TodoList todos={tripTodos(data, trip.id)} onAdd={(title) => actions.addTodo(trip.id, title)}
        onToggle={(id) => { actions.toggleTodo(id) }} onDelete={(id) => { actions.deleteTodo(id) }} />
    </TripView>
  )
}
```
