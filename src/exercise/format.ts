import { MEASURE_UNITS } from './types.ts'
import type { Amounts, Measure, PlanItem } from './types.ts'

export function amountText(value: number, measure: Measure): string {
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
