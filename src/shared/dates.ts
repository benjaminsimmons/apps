/** A calendar day written YYYY-MM-DD, for example '2027-03-04'. */
export type DateString = string

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  if (month < 1 || month > 12) return false
  if (day < 1 || day > 31) return false
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

export function todayString(now: Date = new Date()): DateString {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function addDays(date: DateString, days: number): DateString {
  const [year, month, day] = date.split('-').map(Number)
  const next = new Date(Date.UTC(year, month - 1, day))
  next.setUTCDate(next.getUTCDate() + days)
  const nextMonth = String(next.getUTCMonth() + 1).padStart(2, '0')
  const nextDay = String(next.getUTCDate()).padStart(2, '0')
  return `${next.getUTCFullYear()}-${nextMonth}-${nextDay}`
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function dayLabel(date: DateString): string {
  if (!isValidDate(date)) throw new Error('Invalid date format')
  const [year, month, day] = date.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day))
  return `${WEEKDAYS[utc.getUTCDay()]} ${day} ${MONTHS[utc.getUTCMonth()]}`
}

/** The day of the week of a date: 0 for Sunday to 6 for Saturday. */
export function dayOfWeek(date: DateString): number {
  return new Date(date + 'T00:00:00Z').getUTCDay()
}

/** The same day so many months later, or the month's last day when it is shorter. */
export function addMonths(date: DateString, count: number): DateString {
  const [year, month, day] = date.split('-').map(Number)
  const months = year * 12 + (month - 1) + count
  const y = Math.floor(months / 12)
  const m = (months % 12) + 1
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${y}-${String(m).padStart(2, '0')}-${String(Math.min(day, last)).padStart(2, '0')}`
}
