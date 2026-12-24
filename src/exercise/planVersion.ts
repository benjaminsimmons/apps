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
