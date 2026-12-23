# exercise progress.ts

**File:** `src/exercise/progress.ts`
**Tests:** `tests/exercise-progress.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`, `src/exercise/types.ts`, `src/exercise/format.ts`

## Purpose
Progress over time for one exercise: its best set on each day it was logged, the points of a simple trend line
to draw as an inline picture, and one sentence that says the same in words (so the picture is never the only way
to read it).

## Interface
```ts
import type { Amounts, DateString, ExerciseData, Measure } from './types.ts'

export interface HistoryPoint {
  date: DateString
  /** The day's best set. */
  best: Amounts
  /** The best set's number for the type's first measure; 0 when it has none. */
  value: number
}

/** A point in the trend picture, whose `viewBox` is `0 0 300 100`. */
export interface TrendPoint {
  x: number
  y: number
}

export function bestSet(sets: Amounts[], measures: Measure[]): Amounts | null
export function history(data: ExerciseData, exerciseId: string): HistoryPoint[]
export function trendPoints(values: number[]): TrendPoint[]
export function trendSummary(points: HistoryPoint[], measures: Measure[]): string
```

## Rules
- **imports**: the file has exactly these value import lines, plus one `import type { … } from './types.ts'` line naming only the types the file uses:
  ```ts
  import { live } from '../shared/records.ts'
  import { dayLabel } from '../shared/dates.ts'
  import { amountText } from './format.ts'
  ```
- **best**: `bestSet(sets, measures)` is null when `sets` or `measures` is empty. Otherwise it is the set with the highest number for `measures[0]` (a missing number counts as 0); on a tie, the one with the higher number for `measures[1]` (missing counts as 0); on a further tie, the earliest. Example: `bestSet([{ reps: 10, kilograms: 5 }, { reps: 10, kilograms: 7 }, { reps: 8, kilograms: 9 }], ['reps', 'kilograms'])` gives `{ reps: 10, kilograms: 7 }`.
- **history**: `history(data, exerciseId)` is `[]` unless the exercise is live and its type is live. Otherwise it takes the live logs for that exercise, groups them by `date`, and gives one `HistoryPoint` per date, oldest first: `best` is `bestSet` of every set logged that day (logs in list order, sets in order) with the type's measures, and `value` is `best[measures[0]] ?? 0`. `bestSet` can give `null`, so it is written exactly `const best = bestSet(sets, type.measures) ?? {}` and `const value = best[type.measures[0]] ?? 0`. The whole function, exactly:
  ```ts
  export function history(data: ExerciseData, exerciseId: string): HistoryPoint[] {
    const exercise = live(data.exercises).find((e) => e.id === exerciseId)
    const type = exercise ? live(data.types).find((t) => t.id === exercise.typeId) : undefined
    if (!exercise || !type) return []
    const byDate = new Map<DateString, Amounts[]>()
    for (const log of live(data.logs)) {
      if (log.exerciseId !== exerciseId) continue
      byDate.set(log.date, [...(byDate.get(log.date) ?? []), ...log.sets])
    }
    return [...byDate.keys()].sort().map((date) => {
      const best = bestSet(byDate.get(date)!, type.measures) ?? {}
      const value = best[type.measures[0]] ?? 0
      return { date, best, value }
    })
  }
  ```
- **points**: `trendPoints(values)` gives one point per value. `x` is `150` when there is one value, otherwise `10 + i * 280 / (n - 1)` for the value at index `i` of `n`. `y` is `50` when every value is the same, otherwise `90 - (v - min) / (max - min) * 80`, so the smallest value is at the bottom (90) and the largest at the top (10). Both are rounded to one decimal place with `Math.round(n * 10) / 10`. Example: `trendPoints([8, 10, 12])` gives `[{ x: 10, y: 90 }, { x: 150, y: 50 }, { x: 290, y: 10 }]`; `trendPoints([])` gives `[]`. Exactly:
  ```ts
  export function trendPoints(values: number[]): TrendPoint[] {
    const n = values.length
    const min = Math.min(...values)
    const max = Math.max(...values)
    const round = (v: number) => Math.round(v * 10) / 10
    return values.map((v, i) => ({
      x: round(n === 1 ? 150 : 10 + (i * 280) / (n - 1)),
      y: round(max === min ? 50 : 90 - ((v - min) / (max - min)) * 80),
    }))
  }
  ```
- **summary**: `trendSummary(points, measures)` writes each number with `amountText(n, measures[0])` and each date with `dayLabel`. With no points (or no measures) it is `Nothing logged yet.`; with one, `Logged once: ` + the number + ` on ` + the date + `.`; with more, `From ` + the first point's number + ` on ` + its date + ` to ` + the last point's number + ` on ` + its date + `. Best: ` + the highest value + `.` Example: `'From 8 reps on Mon 28 Dec to 12 reps on Mon 4 Jan. Best: 12 reps.'`

## Out of scope
Drawing the picture (`TrendLine.tsx`), several exercises at once (`views.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
    const best = bestSet(byDate.get(date)!, type.measures) ?? {}
=======
    const best = bestSet(byDate.get(date) ?? [], type.measures) ?? {}
>>>>>>> REPLACE
```
