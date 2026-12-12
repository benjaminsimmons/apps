# exercise TodayView.tsx

**File:** `src/exercise/TodayView.tsx`
**Tests:** `tests/exercise-TodayView.test.tsx`
**Depends on:** `src/shared/dates.ts`, `src/exercise/types.ts`, `src/exercise/views.ts`, `src/exercise/log.ts`, `src/exercise/LogForm.tsx`

## Purpose
The Exercise planner's home page: today's exercises from every plan in use, each with its target and what is
already done, and a Log button that opens the sets form under it.

## Interface
```ts
import type { JSX } from 'react'
import type { DateString } from './types.ts'
import type { TodayItem } from './views.ts'
import type { LogInput } from './log.ts'

export interface TodayViewProps {
  today: DateString
  /** `todayItems(data, today)`. */
  items: TodayItem[]
  /** True when at least one live plan is in use. */
  planInUse: boolean
  /** True when the sets were saved. */
  onLog: (input: LogInput) => boolean
}

export function TodayView(props: TodayViewProps): JSX.Element
```

## Rules
- **section**: a `<section className="today" aria-labelledby="view-title">` starting with `<h1 id="view-title">` reading `Today` and `<p className="subtitle">` reading `dayLabel(today)` (for example `Mon 4 Jan`).
- **no-plan**: with no items and `planInUse` false: `<p className="empty">` reading `No plan in use yet.` and a `<p>` holding `<a href="#/exercise/templates">Start from a template</a>`, the text ` or `, `<a href="#/exercise/plans">make your own plan</a>` and `.`
- **rest-day**: with no items and `planInUse` true: `<p className="empty">` reading `Nothing planned for today. Enjoy the rest.` and a `<p>` holding `<a href="#/exercise/plans">See your plans</a>`.
- **list**: otherwise a `<ul className="today-items">` with one `<li key={t.key}>` per item, in order, each holding `<div className="today-row">` with: `<a className="today-name">` linking to `'#/exercise/library/' + encodeURIComponent(exercise.id)` with the exercise's name; `<span className="today-target">` with `target`; `<span className="today-done">` with `done`, only when it is not `''`; and a `type="button"` button with `className="secondary"` reading `Log`, with `aria-label={'Log ' + exercise.name}` and `aria-expanded` true while its form is open.
- **log-open**: pressing `Log` opens a `LogForm` straight after that item's `today-row`, inside the same `<li>`, with `idPrefix` `'log-' + index`, the item's exercise id, `measures` and `start`, `date` `today`, `submitLabel` `Save sets`, and `onCancel` closing it. Only one form is open at a time: pressing another item's `Log` moves it, and pressing the same `Log` again closes it.
- **log-save**: the form's `onSave` calls `onLog(input)`; when that returns true the form closes; it returns what `onLog` returned.
- **caution**: last in the section, always, `<p className="caution">` reading `Stop if anything hurts. Check with your doctor before starting a new exercise routine.`

## Shape
```tsx
import { useState, type JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import type { DateString } from './types.ts'
import type { TodayItem } from './views.ts'
import type { LogInput } from './log.ts'
import { LogForm } from './LogForm.tsx'

// one item, inside <ul className="today-items">{props.items.map((t, i) => ( … ))}</ul>, with const [open, setOpen] = useState<string | null>(null):
<li key={t.key}>
  <div className="today-row">
    <a className="today-name" href={'#/exercise/library/' + encodeURIComponent(t.exercise.id)}>{t.exercise.name}</a>
    <span className="today-target">{t.target}</span>
    {t.done !== '' && <span className="today-done">{t.done}</span>}
    <button type="button" className="secondary" aria-label={'Log ' + t.exercise.name} aria-expanded={open === t.key} onClick={() => setOpen(open === t.key ? null : t.key)}>Log</button>
  </div>
  {open === t.key && (
    <LogForm idPrefix={'log-' + i} exerciseId={t.exercise.id} measures={t.measures} start={t.start} date={props.today} submitLabel="Save sets"
      onSave={(input) => { const ok = props.onLog(input); if (ok) setOpen(null); return ok }} onCancel={() => setOpen(null)} />
  )}
</li>
```

## Out of scope
Changing plans (the plan page does that).
