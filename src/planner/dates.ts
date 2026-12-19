import type { DateString, Repeat, RepeatRule } from './types.ts'
import { addDays, dayOfWeek } from '../shared/dates.ts'

export { addDays, isValidDate, todayString } from '../shared/dates.ts'

export function isOverdue(due: DateString | null, today: DateString): boolean {
  if (due === null) return false
  return due < today
}

export function formatDue(due: DateString, today: DateString): string {
  if (due === today) return 'Today'
  
  const tomorrow = addDays(today, 1)
  if (due === tomorrow) return 'Tomorrow'
  
  const yesterday = addDays(today, -1)
  if (due === yesterday) return 'Yesterday'
  
  const [year, month, day] = due.split('-').map(Number)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${day} ${months[month - 1]} ${year}`
}

/** True when `v` is a custom repeat the app can use. */
export function isRepeatRule(v: unknown): v is RepeatRule {
  if (typeof v !== 'object' || v === null) return false
  const { every, unit, days } = v as Record<string, unknown>
  if (typeof every !== 'number' || !Number.isInteger(every) || every < 1 || every > 99) return false
  if (unit !== 'days' && unit !== 'weeks' && unit !== 'months' && unit !== 'years') return false
  return days === undefined || (Array.isArray(days) && days.every((d) => Number.isInteger(d) && d >= 1 && d <= 7))
}

/** A custom repeat in words, such as "Every 2 weeks on Mon, Wed, Fri". */
export function repeatText(rule: RepeatRule): string {
  const often = rule.every === 1 ? 'Every ' + rule.unit.slice(0, -1) : `Every ${rule.every} ${rule.unit}`
  if (rule.unit !== 'weeks' || !rule.days || rule.days.length === 0) return often
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  return often + ' on ' + [...rule.days].sort((a, b) => a - b).map((d) => names[d - 1]).join(', ')
}

function addMonths(date: DateString, count: number): DateString {
  const [year, month, day] = date.split('-').map(Number)
  const months = year * 12 + (month - 1) + count
  const y = Math.floor(months / 12)
  const m = (months % 12) + 1
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${y}-${String(m).padStart(2, '0')}-${String(Math.min(day, last)).padStart(2, '0')}`
}

function nextCustom(date: DateString, rule: RepeatRule): DateString {
  if (rule.unit === 'days') return addDays(date, rule.every)
  if (rule.unit === 'months') return addMonths(date, rule.every)
  if (rule.unit === 'years') return addMonths(date, rule.every * 12)
  const days = [...(rule.days ?? [])].sort((a, b) => a - b)
  if (days.length === 0) return addDays(date, rule.every * 7)
  const today = dayOfWeek(date) === 0 ? 7 : dayOfWeek(date)
  const later = days.find((d) => d > today)
  if (later !== undefined) return addDays(date, later - today)
  return addDays(date, 1 - today + rule.every * 7 + days[0] - 1)
}

export function nextDate(date: DateString, repeat: Repeat, rule?: RepeatRule): DateString {
  switch (repeat) {
    case 'daily':
      return addDays(date, 1)
    case 'weekly':
      return addDays(date, 7)
    case 'monthly': {
      const [year, month, day] = date.split('-').map(Number)
      const nextMonth = month === 12 ? 1 : month + 1
      const nextYear = month === 12 ? year + 1 : year
      const lastDayOfMonth = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate()
      const actualDay = Math.min(day, lastDayOfMonth)
      const nextMonthStr = String(nextMonth).padStart(2, '0')
      const actualDayStr = String(actualDay).padStart(2, '0')
      return `${nextYear}-${nextMonthStr}-${actualDayStr}`
    }
    case 'yearly': {
      const [y, m, d] = date.split('-').map(Number)
      const nextYear = y + 1
      if (m === 2 && d === 29) {
        return `${nextYear}-02-28`
      }
      return `${nextYear}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    }
    case 'weekdays': {
      let next = addDays(date, 1)
      while (dayOfWeek(next) === 0 || dayOfWeek(next) === 6) {
        next = addDays(next, 1)
      }
      return next
    }
    case 'none':
      return date
    case 'custom':
      return rule ? nextCustom(date, rule) : date
  }
}
