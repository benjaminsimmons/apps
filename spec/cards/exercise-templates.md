# exercise templates.ts

**File:** `src/exercise/templates.ts`
**Tests:** `tests/exercise-templates.test.ts`
**Depends on:** `src/shared/records.ts`, `src/exercise/types.ts`

## Purpose
Copying a ready-made plan into the user's data: the exercise types and exercises it needs (only those not
already there), and a new plan of the user's own that they can change. The template itself never changes.

## Interface
```ts
import type { ExerciseData, Template } from './types.ts'

export function applyTemplate(data: ExerciseData, template: Template, now: Date, planId: string): ExerciseData
```

## Rules
- **imports**: the file has exactly these import lines:
  ```ts
  import type { Rec } from '../shared/records.ts'
  import type { ExerciseData, Template } from './types.ts'
  ```
- **bring**: each of the template's types, then each of its exercises, is brought in by id with `bring`, exactly as in the Shape: when the data has no record with that id it is appended; when it has one marked `deleted: true` that one is replaced, in its place; when it has a live one, the user's own is kept unchanged. Every record brought in is a copy stamped with `updatedAt: now.toISOString()`.
- **plan**: a new plan is appended: `{ id: planId, name: template.plan.name, active: true, items, updatedAt: now.toISOString() }`, where `items` is `template.plan.items.map((i) => ({ ...i, target: { ...i.target } }))`, so the user's plan never shares objects with the template.
- **twice**: applying the same template twice adds its types and exercises once, and a second plan.
- **unchanged**: the template and the data given are never changed.

## Shape
```ts
import type { Rec } from '../shared/records.ts'
import type { ExerciseData, Template } from './types.ts'

function bring<T extends Rec>(list: T[], fresh: T[]): T[] {
  let out = list
  for (const record of fresh) {
    const found = out.find((r) => r.id === record.id)
    if (found === undefined) out = [...out, record]
    else if (found.deleted === true) out = out.map((r) => (r.id === record.id ? record : r))
  }
  return out
}

export function applyTemplate(data: ExerciseData, template: Template, now: Date, planId: string): ExerciseData {
  const at = now.toISOString()
  const types = bring(data.types, template.types.map((t) => ({ ...t, measures: [...t.measures], updatedAt: at })))
  const exercises = bring(data.exercises, template.exercises.map((e) => ({ ...e, updatedAt: at })))
  const items = template.plan.items.map((i) => ({ ...i, target: { ...i.target } }))
  return { ...data, types, exercises, plans: [...data.plans, { id: planId, name: template.plan.name, active: true, items, updatedAt: at }] }
}
```

## Out of scope
The templates themselves (`starter.ts`).
