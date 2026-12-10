# trip TripTools.tsx

**File:** `src/trip/TripTools.tsx`
**Tests:** `tests/trip-TripTools.test.tsx`
**Depends on:** `src/trip/types.ts`, `src/trip/TripForm.tsx`

## Purpose
"Trip options" on a trip's page: change its name or dates, or delete it with a second click to confirm.

## Interface
```ts
import type { JSX } from 'react'
import type { Trip } from './types.ts'

export interface TripToolsProps {
  trip: Trip
  onSave: (name: string, start: string, end: string) => boolean
  onDelete: () => void
}

export function TripTools(props: TripToolsProps): JSX.Element
```

## Rules
- **details**: a `<details className="list-tools">` with `<summary>` reading `Trip options`.
- **edit**: inside, `<TripForm idPrefix="edit-trip" name={trip.name} start={trip.start} end={trip.end} submitLabel="Save trip" onSave={…} />`; when `onSave` returns true, a `<p role="status">` after it reads `Trip saved.`
- **delete-confirm**: then a `<div className="list-delete">` holding `type="button"` button `Delete trip` with `className="danger"`. Clicking it shows instead a `<p>` reading `Delete this trip? Its bookings and to-dos go too.`, a `danger` button `Yes, delete this trip` that calls `onDelete`, and a `secondary` button `Keep it` that brings `Delete trip` back. All buttons are `type="button"`.

## Shape
```tsx
<details className="list-tools">
  <summary>Trip options</summary>
  <TripForm idPrefix="edit-trip" name={props.trip.name} start={props.trip.start} end={props.trip.end} submitLabel="Save trip"
    onSave={(name, start, end) => { const ok = props.onSave(name, start, end); setSaved(ok); return ok }} />
  {saved && <p role="status">Trip saved.</p>}
  <div className="list-delete">
    {confirming ? (
      <>
        <p>Delete this trip? Its bookings and to-dos go too.</p>
        <button type="button" className="danger" onClick={props.onDelete}>Yes, delete this trip</button>
        <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
      </>
    ) : (
      <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete trip</button>
    )}
  </div>
</details>
```

## Out of scope
Going to another page after a delete (the page does that).
