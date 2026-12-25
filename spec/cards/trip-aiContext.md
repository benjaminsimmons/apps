# trip aiContext.ts

**File:** `src/trip/aiContext.ts`
**Tests:** `tests/trip-aiContext.test.ts`
**Depends on:** `src/trip/types.ts`, `src/shared/AskAiPanel.tsx`

## Purpose
What the Trip planner offers to share in the "Ask an AI" panel: the trips, their bookings and the to-dos, as JSON
another AI can read against the schema ("Apps: the Ask an AI panel in every app, adding Planner and Trip planner").

## Interface
```ts
import type { TripData } from './types.ts'
import type { AskAiContext } from '../shared/AskAiPanel.tsx'

export function tripContext(data: TripData): AskAiContext[]
```

## Rules
- **parts**: three parts, in this order, each built only from live records (not `deleted: true`), in the order they are in `data`:
  `My trips` with `JSON.stringify(` the live trips `)`; `Bookings` with `JSON.stringify(` the live bookings `)`;
  `To-dos` with `JSON.stringify(` the live to-dos `)`.
- **empty**: a part with nothing to share has text `''`, so the prompt leaves it out.

## Shape
The whole file, exactly:
```ts
import type { TripData } from './types.ts'
import type { AskAiContext } from '../shared/AskAiPanel.tsx'

const asText = <T extends { deleted?: boolean }>(list: T[]): string => {
  const live = list.filter((r) => r.deleted !== true)
  return live.length > 0 ? JSON.stringify(live) : ''
}

export function tripContext(data: TripData): AskAiContext[] {
  return [
    { label: 'My trips', text: asText(data.trips) },
    { label: 'Bookings', text: asText(data.bookings) },
    { label: 'To-dos', text: asText(data.todos) },
  ]
}
```

## Out of scope
The panel itself, and anything about Gemini.
