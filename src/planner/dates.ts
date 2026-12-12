import type { DateString, Repeat } from './types.ts'
import { addDays } from '../shared/dates.ts'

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

export function nextDate(date: DateString, repeat: Repeat): DateString {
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
      const getDayOfWeek = (d: DateString) => {
        const [y, m, day] = d.split('-').map(Number)
        return new Date(Date.UTC(y, m - 1, day)).getUTCDay()
      }
      while (getDayOfWeek(next) === 0 || getDayOfWeek(next) === 6) {
        next = addDays(next, 1)
      }
      return next
    }
    case 'none':
      return date
  }
}
