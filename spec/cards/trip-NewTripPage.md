# trip NewTripPage.tsx

**File:** `src/trip/NewTripPage.tsx`
**Tests:** `tests/trip-NewTripPage.test.tsx`
**Depends on:** `src/trip/actions.ts`, `src/trip/TripForm.tsx`

## Purpose
Trip planner's page that makes a trip.

## Interface
```ts
export interface NewTripPageProps {
  /** True when there are no trips yet, which shows the welcome. */
  first: boolean
  actions: TripActions
  /** Called with the new trip's id. */
  onMade: (id: string) => void
}

export function NewTripPage(props: NewTripPageProps): JSX.Element
```

## Rules
- **welcome**: the line under `New trip` welcomes someone with no trips yet (`first`), and otherwise only says what to fill in. A link to the guide follows the form.
- **make**: saving calls `actions.addTrip`; when it gives an id, `onMade` is called with it, and otherwise the form keeps what was typed.

## Out of scope
The boxes and their checks, which are in `TripForm.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
