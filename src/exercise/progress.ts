import { live } from '../shared/records.ts'
import { dayLabel } from '../shared/dates.ts'
import { amountText } from './format.ts'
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

export function bestSet(sets: Amounts[], measures: Measure[]): Amounts | null {
  if (sets.length === 0 || measures.length === 0) return null
  
  let best: Amounts = {}
  let bestValue = -Infinity
  let bestSecondValue = -Infinity
  
  for (const set of sets) {
    const value = set[measures[0]] ?? 0
    const secondValue = measures.length > 1 ? (set[measures[1]] ?? 0) : -Infinity
    
    if (value > bestValue || (value === bestValue && secondValue > bestSecondValue)) {
      best = set
      bestValue = value
      bestSecondValue = secondValue
    }
  }
  
  return best
}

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
    const best = bestSet(byDate.get(date) ?? [], type.measures) ?? {}
    const value = best[type.measures[0]] ?? 0
    return { date, best, value }
  })
}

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

export function trendSummary(points: HistoryPoint[], measures: Measure[]): string {
  if (points.length === 0 || measures.length === 0) return 'Nothing logged yet.'
  
  if (points.length === 1) {
    const point = points[0]
    return `Logged once: ${amountText(point.value, measures[0])} on ${dayLabel(point.date)}.`
  }
  
  const first = points[0]
  const last = points[points.length - 1]
  const maxValue = Math.max(...points.map(p => p.value))
  
  return `From ${amountText(first.value, measures[0])} on ${dayLabel(first.date)} to ${amountText(last.value, measures[0])} on ${dayLabel(last.date)}. Best: ${amountText(maxValue, measures[0])}.`
}
