# exercise TypesView.tsx

**File:** `src/exercise/TypesView.tsx`
**Tests:** `tests/exercise-TypesView.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/library.ts`, `src/exercise/views.ts`

## Purpose
Exercise types are data, not code: each says what a set of that kind of exercise counts (reps, seconds,
kilograms, kilometres). This page lists them, makes new ones, and deletes ones no exercise uses.

## Interface
```ts
import type { JSX } from 'react'
import type { ExerciseType } from './types.ts'
import type { TypeInput } from './library.ts'

export interface TypesViewProps {
  /** The live types, in order (`liveTypes`). */
  types: ExerciseType[]
  /** How many live exercises use a type (`typeUses`). */
  usesOf: (typeId: string) => number
  /** True when the type was added. */
  onAdd: (input: TypeInput) => boolean
  onDelete: (typeId: string) => void
}

export function TypesView(props: TypesViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Exercise types` and `<p className="subtitle">` reading `A type says what you count for an exercise. Change these to suit any kind of plan.`
- **list**: a `<ul className="type-list">` with one `<li>` per type, in order: `<span className="name">` with its name, `<span className="count">` with its measures' labels in `MEASURES` order, lower case, joined with `, ` (for example `reps, kilograms`), then the delete control. With no types, `<p className="empty">` reading `No types yet. Add one below.` instead.
- **delete**: for a type `usesOf` gives 0, a `type="button"` button with `className="secondary"` reading `Delete`, with `aria-label={'Delete ' + type.name}`, calling `onDelete(type.id)`; otherwise `<span className="hint">` reading `Used by 1 exercise` or `Used by n exercises`, and no button.
- **form**: then `<h2>` reading `Add a type` and a `<form className="type-form">` holding a `<div className="field">` with a visible `<label htmlFor="type-name">` reading `Type name` and `<input id="type-name" type="text" autoComplete="off">`, then `<fieldset className="type-measures">` with `<legend>` reading `What it counts` and, per `MEASURES`, a `<div className="check">` holding `<input type="checkbox" id={'type-measure-' + m}>` and `<label htmlFor={'type-measure-' + m}>` reading `MEASURE_LABELS[m]`, then `<button type="submit">` reading `Add type`. All boxes start empty and unticked.
- **add**: submitting calls `preventDefault()` and `onAdd({ name, measures })` with the name as typed and the ticked measures in `MEASURES` order; when that returns true the name is emptied and every box unticked; when false everything stays.

## Shape
```tsx
import { useState, type FormEvent, type JSX } from 'react'
import { MEASURES, MEASURE_LABELS, type ExerciseType, type Measure } from './types.ts'
import type { TypeInput } from './library.ts'

const [name, setName] = useState('')
const [ticked, setTicked] = useState<Measure[]>([])
const toggle = (m: Measure) => setTicked(ticked.includes(m) ? ticked.filter((t) => t !== m) : [...ticked, m])
const submit = (event: FormEvent) => {
  event.preventDefault()
  if (props.onAdd({ name, measures: MEASURES.filter((m) => ticked.includes(m)) })) { setName(''); setTicked([]) }
}
const counts = (t: ExerciseType) => MEASURES.filter((m) => t.measures.includes(m)).map((m) => MEASURE_LABELS[m].toLowerCase()).join(', ')
```

## Out of scope
Renaming a type or changing its measures once made (delete and add again while no exercise uses it).
