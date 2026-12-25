# exercise planVersion.ts

**File:** `src/exercise/planVersion.ts`
**Tests:** `tests/exercise-planVersion.test.ts`
**Depends on:** `src/exercise/types.ts`, `src/exercise/views.ts`, `src/exercise/planItems.ts`, `src/exercise/draft.ts`, `src/shared/ReviewChoose.tsx`

## Purpose
Comparing a plan with an AI's updated items day by day, keeping the days the person chose, and naming the
new version of the plan so the old one is kept.

## Interface
```ts
import type { ExerciseData, Plan } from './types.ts'
import type { ItemInput } from './planItems.ts'
import type { PlanDraft } from './draft.ts'
import type { ReviewChooseRow } from '../shared/ReviewChoose.tsx'

export function dayRows(data: ExerciseData, plan: Plan, items: ItemInput[]): ReviewChooseRow[]

export function keepDays(plan: Plan, items: ItemInput[], days: string[]): ItemInput[]

export function versionName(name: string, names: string[]): string

export function versionDraft(data: ExerciseData, plan: Plan, items: ItemInput[], days: string[]): PlanDraft | null
```

## Rules
- **day-rows**: one row for each weekday, in `WEEKDAYS` order (from `./types.ts`), that has an item in `plan.items` or in `items`. A day with neither is left out.
  - `id` is the weekday (`'wed'`), and `title` is its `WEEKDAY_LABELS` name (`Wednesday`).
  - `lines` starts with `Now: ` plus `itemText(data, item)` (from `./views.ts`) for each of the plan's items that day, in plan order. Then come `New: ` plus `itemText` for each of `items` that day, in order.
  - `kind` is `new` when the plan has nothing that day, and `removed` when `items` has nothing that day. Otherwise it is `same` when the two lists of `itemText` are equal, and `changed` when they are not.
  - Example, with the sample plan (Monday chair squat 2×10 and plank 2×20 s, Wednesday wall push-up 2×8, Friday chair squat 3 sets): items that keep Monday the same, give Wednesday a wall push-up for 1 set of 8 reps, drop Friday and add a brisk walk on Saturday give the rows `mon` `same`, `wed` `changed` with lines `['Now: Wall push-up: 2 sets of 8 reps', 'New: Wall push-up: 1 set of 8 reps']`, `fri` `removed` with lines `['Now: Chair squat: 3 sets']`, and `sat` `new` with lines `['New: Brisk walk: 1 set of 2 km']`.
- **keep-days**: goes through `WEEKDAYS` in order. For a weekday in `days`, it takes the items from `items` for that day. For any other weekday, it keeps the plan's own items for that day as `{ day, exerciseId, sets, target: { ...target } }`, with no `id`. Neither `plan` nor `items` is changed. Example: with the items above and `days` `['fri']`, the result is the plan's Monday and Wednesday items only.
- **version-name**: the base is `name` without a trailing ` (version N)`, where N is digits. The highest version is 1 (the original), raised to N for every entry of `names` that is exactly the base plus ` (version N)`. The result is the base plus ` (version <highest + 1>)`. When that is over 100 characters, the base is cut so the whole result is exactly 100. Use no regular expression built from the name.
  - `versionName('Gentle start', ['Gentle start', 'Walking'])` gives `'Gentle start (version 2)'`.
  - `versionName('Gentle start (version 2)', ['Gentle start', 'Gentle start (version 2)', 'Gentle start (version 4)'])` gives `'Gentle start (version 5)'`.
  - `versionName('Legs (easy)', ['Legs (easy)', 'Legs (easy) (version 2)'])` gives `'Legs (easy) (version 3)'`.
- **version-draft**: `versionDraft` returns null when `keepDays(plan, items, days)` is empty. Otherwise it returns `{ name: versionName(plan.name, livePlans(data).map((p) => p.name)), items: keepDays(plan, items, days), skipped: 0 }`, using `livePlans` from `./views.ts`, so deleted plans' names do not count.

## Out of scope
Saving, showing anything, reading the AI's answer.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { WEEKDAYS, WEEKDAY_LABELS } from './types.ts'
import { itemText, livePlans } from './views.ts'
import type { ExerciseData, Plan } from './types.ts'
import type { ItemInput } from './planItems.ts'
import type { PlanDraft } from './draft.ts'
import type { ReviewChooseRow } from '../shared/ReviewChoose.tsx'

const MAX_NAME = 100

export function dayRows(data: ExerciseData, plan: Plan, items: ItemInput[]): ReviewChooseRow[] {
  const rows: ReviewChooseRow[] = []
  for (const day of WEEKDAYS) {
    const now = plan.items.filter((item) => item.day === day).map((item) => itemText(data, item))
    const next = items.filter((item) => item.day === day).map((item) => itemText(data, item))
    if (now.length === 0 && next.length === 0) continue
    const same = now.length === next.length && now.every((text, i) => text === next[i])
    const kind = now.length === 0 ? 'new' : next.length === 0 ? 'removed' : same ? 'same' : 'changed'
    rows.push({
      id: day,
      kind,
      title: WEEKDAY_LABELS[day],
      lines: [...now.map((text) => 'Now: ' + text), ...next.map((text) => 'New: ' + text)],
    })
  }
  return rows
}

export function keepDays(plan: Plan, items: ItemInput[], days: string[]): ItemInput[] {
  const kept: ItemInput[] = []
  for (const day of WEEKDAYS) {
    if (days.includes(day)) {
      kept.push(...items.filter((item) => item.day === day))
    } else {
      for (const item of plan.items) {
        if (item.day === day) kept.push({ day, exerciseId: item.exerciseId, sets: item.sets, target: { ...item.target } })
      }
    }
  }
  return kept
}

/** The number N when `text` is exactly `base + ' (version N)'`, or null. */
function versionOf(text: string, base: string): number | null {
  const head = base + ' (version '
  if (!text.startsWith(head) || !text.endsWith(')')) return null
  const digits = text.slice(head.length, -1)
  if (digits === '' || ![...digits].every((c) => c >= '0' && c <= '9')) return null
  return Number(digits)
}

function baseOf(name: string): string {
  const close = name.lastIndexOf(' (version ')
  if (close < 0) return name
  const base = name.slice(0, close)
  return versionOf(name, base) === null ? name : base
}

export function versionName(name: string, names: string[]): string {
  const base = baseOf(name)
  let highest = 1
  for (const other of names) {
    const n = versionOf(other, base)
    if (n !== null && n > highest) highest = n
  }
  const tail = ' (version ' + (highest + 1) + ')'
  return base.length + tail.length > MAX_NAME ? base.slice(0, MAX_NAME - tail.length) + tail : base + tail
}

export function versionDraft(data: ExerciseData, plan: Plan, items: ItemInput[], days: string[]): PlanDraft | null {
  const kept = keepDays(plan, items, days)
  if (kept.length === 0) return null
  return { name: versionName(plan.name, livePlans(data).map((p) => p.name)), items: kept, skipped: 0 }
}
```
