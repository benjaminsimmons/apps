import { MEASURE_UNITS } from './types.ts'
import type { Amounts, Measure, PlanItem } from './types.ts'

/** A number with its unit. Two minutes or more, in whole minutes, reads as minutes. */
export function amountText(value: number, measure: Measure): string {
  if (measure === 'seconds' && value >= 120 && value % 60 === 0) return String(value / 60) + ' min'
  return String(value) + ' ' + MEASURE_UNITS[measure]
}

export function setText(set: Amounts, measures: Measure[]): string {
  const parts: string[] = []
  for (const measure of measures) {
    const amount = set[measure]
    if (measure in set && typeof amount === 'number') {
      parts.push(amountText(amount, measure))
    }
  }
  return parts.join(', ')
}

export function targetText(item: Pick<PlanItem, 'sets' | 'target'>, measures: Measure[]): string {
  const setsText = item.sets === 1 ? '1 set' : `${item.sets} sets`
  const targetText = setText(item.target, measures)
  return targetText ? `${setsText} of ${targetText}` : setsText
}

export function setsText(sets: Amounts[], measures: Measure[]): string {
  const parts: string[] = []
  for (const set of sets) {
    const text = setText(set, measures)
    if (text) {
      parts.push(text)
    }
  }
  return parts.join(' / ')
}
