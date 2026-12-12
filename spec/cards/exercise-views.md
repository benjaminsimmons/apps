# exercise views.ts

**File:** `src/exercise/views.ts`
**Tests:** `tests/exercise-views.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`, `src/exercise/types.ts`, `src/exercise/format.ts`, `src/exercise/progress.ts`, `src/exercise/starter.ts`

## Purpose
What the screens show, worked out from the data: the lists in order, today's exercises with what is already
done, a plan day by day, short facts about plans and templates, an exercise's log, and the progress rows.

## Interface
```ts
import type { DateString, Exercise, ExerciseData, ExerciseType, Measure, Plan, PlanItem, Template, Weekday } from './types.ts'
import type { TrendPoint } from './progress.ts'

export interface TodayItem {
  /** `plan.id + '/' + item.id`, unique on the page. */
  key: string
  plan: Plan
  item: PlanItem
  exercise: Exercise
  measures: Measure[]
  /** `targetText(item, measures)`. */
  target: string
  /** What is logged today for this exercise, for example `Done: 2 sets, best 10 reps`; `''` when nothing is. */
  done: string
  /** The log form's starting boxes: one row per planned set, each the target for each measure as text (`''` when none). */
  start: string[][]
}

export interface PlanDayView {
  day: Weekday
  /** For example `Monday`. */
  label: string
  items: { item: PlanItem; exercise: Exercise; target: string }[]
}

export interface LogRow {
  id: string
  /** For example `Mon 4 Jan`. */
  label: string
  /** `setsText(sets, measures)`. */
  text: string
}

export interface ProgressRow {
  exercise: Exercise
  points: TrendPoint[]
  summary: string
  /** Read out for the picture: `Best set each day for ` + the exercise's name. */
  label: string
}

export function liveTypes(data: ExerciseData): ExerciseType[]
export function liveExercises(data: ExerciseData): Exercise[]
export function livePlans(data: ExerciseData): Plan[]
export function measuresOf(data: ExerciseData, exerciseId: string): Measure[]
export function weekdayOf(date: DateString): Weekday
export function todayItems(data: ExerciseData, today: DateString): TodayItem[]
export function planDays(data: ExerciseData, plan: Plan): PlanDayView[]
export function planFacts(plan: Plan): string
export function templateFacts(template: Template): string
export function typeUses(data: ExerciseData, typeId: string): number
export function logRows(data: ExerciseData, exerciseId: string): LogRow[]
export function progressRows(data: ExerciseData): ProgressRow[]
export function itemText(data: ExerciseData, input: Pick<PlanItem, 'exerciseId' | 'sets' | 'target'>): string
```

## Rules
- **imports**: the file has exactly these value import lines, plus the two `import type` lines of the Interface (trimmed to the types the file uses):
  ```ts
  import { live } from '../shared/records.ts'
  import { dayLabel } from '../shared/dates.ts'
  import { WEEKDAYS, WEEKDAY_LABELS } from './types.ts'
  import { setText, setsText, targetText } from './format.ts'
  import { bestSet, history, trendPoints, trendSummary } from './progress.ts'
  ```
- **lists**: `liveTypes`, `liveExercises` and `livePlans` give the records that are not deleted, sorted by their lower-case name (`a.name.toLowerCase().localeCompare(b.name.toLowerCase())`).
- **measures**: `measuresOf(data, exerciseId)` is the measures of the live type of the live exercise with that id, or `[]` when either is missing.
- **weekday**: `weekdayOf(date)` is exactly `WEEKDAYS[(new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7]`. Example: `weekdayOf('2027-01-04')` gives `'mon'`; `weekdayOf('2027-01-10')` gives `'sun'`.
- **today**: `todayItems(data, today)` goes through `livePlans(data)` in order, keeping plans whose `active` is true, and gives one `TodayItem` per item whose `day` is `weekdayOf(today)` and whose exercise is live, in the plan's item order. Items of plans not in use never show.
- **done**: an item's `done` is `''` when no live log for its exercise has `date === today`. Otherwise, with `sets` every set of those logs in list order and `n` their number, it is `'Done: '` + (`'1 set'` or `n + ' sets'`) + `', best '` + `setText(bestSet(sets, measures), measures)`, leaving out `', best …'` when that text would be `''`. Example: `Done: 2 sets, best 25 s`. Collect the sets exactly as `const sets = logs.flatMap((l) => l.sets)`, with no type written and never `any` (lint refuses `any`).
- **start**: an item's `start` is `item.sets` rows, each `measures.map((m) => item.target[m] === undefined ? '' : String(item.target[m]))`. Example: 2 sets with target `{ reps: 10 }` give `[['10'], ['10']]`.
- **plan-days**: `planDays(data, plan)` gives, for each day in `WEEKDAYS` order that has at least one item whose exercise is live, `{ day, label: WEEKDAY_LABELS[day], items }`, the items in plan order, each `{ item, exercise, target: targetText(item, measuresOf(data, item.exerciseId)) }`. Days with nothing are left out.
- **plan-facts**: `planFacts(plan)` counts the different days among the plan's items: `No exercises yet` for none, `1 day a week`, or `n + ' days a week'`.
- **template-facts**: `templateFacts(template)` counts the different exercise ids and the different days among the template plan's items: `'7 exercises, 3 days a week'`, with `1 exercise` and `1 day a week` for one.
- **type-uses**: `typeUses(data, typeId)` is the number of live exercises with that `typeId`.
- **log-rows**: `logRows(data, exerciseId)` gives one `LogRow` per live log of that exercise, newest date first; entries of the same day put the one later in the list first. Write it as `live(data.logs).filter(…).reverse()` followed by a sort on `b.date.localeCompare(a.date)` (the sort keeps equal dates in order). `label` is `dayLabel(entry.date)` and `text` is `setsText(entry.sets, measuresOf(data, exerciseId))`.
- **progress-rows**: `progressRows(data)` gives, for each exercise of `liveExercises(data)` whose `history(data, exercise.id)` is not empty, `{ exercise, points: trendPoints(h.map((p) => p.value)), summary: trendSummary(h, measuresOf(data, exercise.id)), label: 'Best set each day for ' + exercise.name }`.
- **item-text**: `itemText(data, input)` is the live exercise's name, or `Unknown exercise` when there is none, then `': '`, then `targetText(input, measuresOf(data, input.exerciseId))`. Example: `'Chair squat: 2 sets of 10 reps'`.

## Shape
The whole file, exactly. It uses the shared `dayOfWeek` (`src/shared/dates.ts`) and `byName` (`src/shared/records.ts`) instead of writing them again:
```ts
import { byName, live } from '../shared/records.ts'
import { dayLabel, dayOfWeek } from '../shared/dates.ts'
import { WEEKDAYS, WEEKDAY_LABELS } from './types.ts'
import { setText, setsText, targetText } from './format.ts'
import { bestSet, history, trendPoints, trendSummary } from './progress.ts'

import type { DateString, Exercise, ExerciseData, ExerciseType, Measure, Plan, PlanItem, Template, Weekday } from './types.ts'
import type { TrendPoint } from './progress.ts'

export interface TodayItem {
  /** `plan.id + '/' + item.id`, unique on the page. */
  key: string
  plan: Plan
  item: PlanItem
  exercise: Exercise
  measures: Measure[]
  /** `targetText(item, measures)`. */
  target: string
  /** What is logged today for this exercise, for example `Done: 2 sets, best 10 reps`; `''` when nothing is. */
  done: string
  /** The log form's starting boxes: one row per planned set, each the target for each measure as text (`''` when none). */
  start: string[][]
}

export interface PlanDayView {
  day: Weekday
  /** For example `Monday`. */
  label: string
  items: { item: PlanItem; exercise: Exercise; target: string }[]
}

export interface LogRow {
  id: string
  /** For example `Mon 4 Jan`. */
  label: string
  /** `setsText(sets, measures)`. */
  text: string
}

export interface ProgressRow {
  exercise: Exercise
  points: TrendPoint[]
  summary: string
  /** Read out for the picture: `Best set each day for ` + the exercise's name. */
  label: string
}

export function liveTypes(data: ExerciseData): ExerciseType[] {
  return live(data.types).sort(byName)
}

export function liveExercises(data: ExerciseData): Exercise[] {
  return live(data.exercises).sort(byName)
}

export function livePlans(data: ExerciseData): Plan[] {
  return live(data.plans).sort(byName)
}

export function measuresOf(data: ExerciseData, exerciseId: string): Measure[] {
  const exercise = live(data.exercises).find(e => e.id === exerciseId)
  if (!exercise) return []
  const type = live(data.types).find(t => t.id === exercise.typeId)
  return type ? type.measures : []
}

export function weekdayOf(date: DateString): Weekday {
  return WEEKDAYS[(dayOfWeek(date) + 6) % 7]
}

export function todayItems(data: ExerciseData, today: DateString): TodayItem[] {
  const result: TodayItem[] = []
  const day = weekdayOf(today)
  
  for (const plan of livePlans(data)) {
    if (!plan.active) continue
    
    for (const item of plan.items) {
      if (item.day !== day) continue
      
      const exercise = live(data.exercises).find(e => e.id === item.exerciseId)
      if (!exercise) continue
      
      const measures = measuresOf(data, item.exerciseId)
      
      const key = `${plan.id}/${item.id}`
      const target = targetText(item, measures)
      
      const logs = live(data.logs).filter(l => l.exerciseId === exercise.id && l.date === today)
      let done = ''
      if (logs.length > 0) {
        const sets = logs.flatMap((l) => l.sets)
        const n = sets.length
        const best = bestSet(sets, measures)
        const bestText = best ? setText(best, measures) : ''
        done = `Done: ${n === 1 ? '1 set' : `${n} sets`}${bestText ? `, best ${bestText}` : ''}`
      }
      
      const start = Array(item.sets).fill(0).map(() => 
        measures.map((m) => 
          item.target[m] === undefined ? '' : String(item.target[m])
        )
      )
      
      result.push({
        key,
        plan,
        item,
        exercise,
        measures,
        target,
        done,
        start
      })
    }
  }
  
  return result
}

export function planDays(data: ExerciseData, plan: Plan): PlanDayView[] {
  const dayItems: Record<Weekday, { item: PlanItem; exercise: Exercise; target: string }[]> = {
    mon: [],
    tue: [],
    wed: [],
    thu: [],
    fri: [],
    sat: [],
    sun: []
  }
  
  for (const item of plan.items) {
    const exercise = live(data.exercises).find(e => e.id === item.exerciseId)
    if (!exercise) continue
    
    const measures = measuresOf(data, item.exerciseId)
    const target = targetText(item, measures)
    
    dayItems[item.day].push({ item, exercise, target })
  }
  
  return WEEKDAYS
    .filter(day => dayItems[day].length > 0)
    .map(day => ({
      day,
      label: WEEKDAY_LABELS[day],
      items: dayItems[day]
    }))
}

export function planFacts(plan: Plan): string {
  if (plan.items.length === 0) return 'No exercises yet'
  
  const days = new Set<Weekday>()
  for (const item of plan.items) {
    days.add(item.day)
  }
  
  const count = days.size
  return `${count} ${count === 1 ? 'day' : 'days'} a week`
}

export function templateFacts(template: Template): string {
  const exerciseIds = new Set<string>()
  const days = new Set<Weekday>()
  
  for (const item of template.plan.items) {
    exerciseIds.add(item.exerciseId)
    days.add(item.day)
  }
  
  const exercises = exerciseIds.size
  const daysCount = days.size
  
  return `${exercises} ${exercises === 1 ? 'exercise' : 'exercises'}, ${daysCount} ${daysCount === 1 ? 'day' : 'days'} a week`
}

export function typeUses(data: ExerciseData, typeId: string): number {
  return live(data.exercises).filter(e => e.typeId === typeId).length
}

export function logRows(data: ExerciseData, exerciseId: string): LogRow[] {
  const logs = live(data.logs)
    .filter(l => l.exerciseId === exerciseId)
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))
  
  const measures = measuresOf(data, exerciseId)
  
  return logs.map(log => ({
    id: log.id,
    label: dayLabel(log.date),
    text: setsText(log.sets, measures)
  }))
}

export function progressRows(data: ExerciseData): ProgressRow[] {
  const exercises = liveExercises(data)
  
  return exercises
    .filter(exercise => {
      const h = history(data, exercise.id)
      return h.length > 0
    })
    .map(exercise => {
      const h = history(data, exercise.id)
      const measures = measuresOf(data, exercise.id)
      
      return {
        exercise,
        points: trendPoints(h.map((p) => p.value)),
        summary: trendSummary(h, measures),
        label: `Best set each day for ${exercise.name}`
      }
    })
}

export function itemText(data: ExerciseData, input: Pick<PlanItem, 'exerciseId' | 'sets' | 'target'>): string {
  const exercise = live(data.exercises).find(e => e.id === input.exerciseId)
  const measures = measuresOf(data, input.exerciseId)
  
  if (!exercise) {
    return `Unknown exercise: ${targetText(input, measures)}`
  }
  
  return `${exercise.name}: ${targetText(input, measures)}`
}
```

## Out of scope
Changing data.
