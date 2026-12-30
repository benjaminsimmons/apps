/** Changes to a whole plan that need no AI ("Exercise planner: quick edits to a plan without AI, such as raising it by 10%").
 * Each takes the plan's exercises and gives them back changed; nothing is saved here. */
import { live } from '../shared/records.ts'
import { bestSet } from './progress.ts'
import { measuresOf } from './views.ts'
import { MEASURES, type Amounts, type ExerciseData, type Measure, type Plan, type Weekday } from './types.ts'
import type { ItemInput } from './planItems.ts'

/** What each target is rounded to: whole reps, 5 seconds, half a kilogram, 0.1 of a kilometre. Also the smallest target left. */
const STEP: Record<Measure, number> = { reps: 1, seconds: 5, kilograms: 0.5, kilometres: 0.1 }
const MAX_SETS = 20

/** The plan's exercises without their ids, leaving out any exercise that no longer exists. */
export function planInputs(data: ExerciseData, plan: Plan): ItemInput[] {
  const there = new Set(live(data.exercises).map((e) => e.id))
  return plan.items.filter((i) => there.has(i.exerciseId)).map((i) => ({ day: i.day, exerciseId: i.exerciseId, sets: i.sets, target: { ...i.target } }))
}

function scaled(value: number, measure: Measure, percent: number): number {
  const step = STEP[measure]
  const near = Number((Math.round(value * (1 + percent / 100) / step) * step).toFixed(1))
  // Rounding never turns a raise into a cut, or a cut into a raise, and never leaves 0.
  return percent > 0 ? Math.max(value, near) : Math.min(value, Math.max(step, near))
}

/** Every target raised by `percent`, or lowered when it is below 0. */
export function scaleTargets(items: ItemInput[], percent: number): ItemInput[] {
  return items.map((i) => {
    const target: Amounts = {}
    for (const m of MEASURES) {
      const value = i.target[m]
      if (value !== undefined) target[m] = scaled(value, m, percent)
    }
    return { ...i, target }
  })
}

/** One set more, or fewer, of every exercise, from 1 to 20. */
export function changeSets(items: ItemInput[], by: 1 | -1): ItemInput[] {
  return items.map((i) => ({ ...i, sets: Math.min(MAX_SETS, Math.max(1, i.sets + by)) }))
}

/** One day's exercises added to the end of another day. */
export function copyDay(items: ItemInput[], from: Weekday, to: Weekday): ItemInput[] {
  if (from === to) return items
  return [...items, ...items.filter((i) => i.day === from).map((i) => ({ ...i, day: to, target: { ...i.target } }))]
}

/** One day's exercises moved to the end of another day. */
export function moveDay(items: ItemInput[], from: Weekday, to: Weekday): ItemInput[] {
  if (from === to) return items
  return [...items.filter((i) => i.day !== from), ...items.filter((i) => i.day === from).map((i) => ({ ...i, day: to }))]
}

/** One exercise in place of another on every day, keeping the targets both can count. */
export function swapExercise(data: ExerciseData, items: ItemInput[], from: string, to: string): ItemInput[] {
  const counts = measuresOf(data, to)
  return items.map((i) => {
    if (i.exerciseId !== from) return i
    const target: Amounts = {}
    for (const m of counts) if (i.target[m] !== undefined) target[m] = i.target[m]
    return { ...i, exerciseId: to, target }
  })
}

/** The best set of the last day the exercise was logged: the heaviest when it counts kilograms, so a light warm-up never wins. */
function lastBest(data: ExerciseData, exerciseId: string): Amounts | null {
  const logs = live(data.logs).filter((l) => l.exerciseId === exerciseId)
  const day = logs.map((l) => l.date).sort().at(-1)
  const measures = measuresOf(data, exerciseId)
  const byWeight = measures.includes('kilograms') ? ['kilograms' as const, ...measures.filter((m) => m !== 'kilograms')] : measures
  return bestSet(logs.filter((l) => l.date === day).flatMap((l) => l.sets), byWeight)
}

/** Each target as the best set of the last day the exercise was logged; one never logged stays as it is. */
export function targetsFromLogs(data: ExerciseData, items: ItemInput[]): ItemInput[] {
  return items.map((i) => {
    const best = lastBest(data, i.exerciseId)
    return best === null ? i : { ...i, target: { ...i.target, ...best } }
  })
}
