import { live } from '../shared/records.ts'
import { dayLabel } from '../shared/dates.ts'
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
  return live(data.types).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
}

export function liveExercises(data: ExerciseData): Exercise[] {
  return live(data.exercises).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
}

export function livePlans(data: ExerciseData): Plan[] {
  return live(data.plans).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
}

export function measuresOf(data: ExerciseData, exerciseId: string): Measure[] {
  const exercise = live(data.exercises).find(e => e.id === exerciseId)
  if (!exercise) return []
  const type = live(data.types).find(t => t.id === exercise.typeId)
  return type ? type.measures : []
}

export function weekdayOf(date: DateString): Weekday {
  return WEEKDAYS[(new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7]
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
