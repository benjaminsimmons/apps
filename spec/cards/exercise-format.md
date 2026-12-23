# exercise format.ts

**File:** `src/exercise/format.ts`
**Tests:** `tests/exercise-format.test.ts`
**Depends on:** `src/exercise/types.ts`

## Purpose
Numbers written the way the Exercise planner shows them: one amount, one set, a plan's target and a list of sets.

## Interface
```ts
import type { Amounts, Measure, PlanItem } from './types.ts'

export function amountText(value: number, measure: Measure): string
export function setText(set: Amounts, measures: Measure[]): string
export function targetText(item: Pick<PlanItem, 'sets' | 'target'>, measures: Measure[]): string
export function setsText(sets: Amounts[], measures: Measure[]): string
```

## Rules
- **imports**: the file has exactly these import lines:
  ```ts
  import { MEASURE_UNITS } from './types.ts'
  import type { Amounts, Measure, PlanItem } from './types.ts'
  ```
- **amount**: `amountText(value, measure)` is `String(value) + ' ' + MEASURE_UNITS[measure]`. Examples: `amountText(10, 'reps')` gives `'10 reps'`, `amountText(2.5, 'kilometres')` gives `'2.5 km'`, `amountText(20, 'seconds')` gives `'20 s'`.
- **set**: `setText(set, measures)` takes each measure of `measures` in order whose value in `set` is a number, writes it with `amountText`, and joins them with `', '`. Values for measures not in `measures` are left out. Examples: `setText({ reps: 10, kilograms: 5 }, ['reps', 'kilograms'])` gives `'10 reps, 5 kg'`; `setText({ kilograms: 5, seconds: 3 }, ['reps', 'kilograms'])` gives `'5 kg'`; `setText({}, ['reps'])` gives `''`.
- **target**: `targetText(item, measures)` is `'1 set'` when `item.sets` is 1, otherwise `item.sets + ' sets'`; then, when `setText(item.target, measures)` is not `''`, `' of '` and that text. Examples: `{ sets: 2, target: { reps: 10 } }` gives `'2 sets of 10 reps'`; `{ sets: 1, target: { seconds: 20 } }` gives `'1 set of 20 s'`; `{ sets: 3, target: {} }` gives `'3 sets'`.
- **sets**: `setsText(sets, measures)` is the `setText` of each set, leaving out any that are `''`, joined with `' / '`. Example: `setsText([{ reps: 10 }, { reps: 9 }], ['reps'])` gives `'10 reps / 9 reps'`.

## Out of scope
Dates (`dayLabel` from `src/shared/dates.ts` writes those), rounding.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
    if (measure in set && typeof set[measure] === 'number') {
      parts.push(amountText(set[measure]!, measure))
=======
    const amount = set[measure]
    if (measure in set && typeof amount === 'number') {
      parts.push(amountText(amount, measure))
>>>>>>> REPLACE
```
