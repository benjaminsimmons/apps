import type { DateString, Repeat } from './types.ts'

export function isValidDate(value: string): boolean {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/
  if (!dateRegex.test(value)) return false
  
  const [yearStr, monthStr, dayStr] = value.split('-')
  const year = parseInt(yearStr, 10)
  const month = parseInt(monthStr, 10)
  const day = parseInt(dayStr, 10)
  
  if (month < 1 || month > 12) return false
  if (day < 1 || day > 31) return false
  
  // Use UTC to avoid daylight saving issues
  const date = new Date(Date.UTC(year, month - 1, day))
  
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function todayString(now: Date = new Date()): DateString {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(date: DateString, days: number): DateString {
  const [yearStr, monthStr, dayStr] = date.split('-')
  const year = parseInt(yearStr, 10)
  const month = parseInt(monthStr, 10) - 1 // JavaScript months are 0-indexed
  const day = parseInt(dayStr, 10)
  
  // Use UTC to avoid daylight saving issues
  const dateObj = new Date(Date.UTC(year, month, day))
  dateObj.setUTCDate(dateObj.getUTCDate() + days)
  
  const newYear = dateObj.getUTCFullYear()
  const newMonth = String(dateObj.getUTCMonth() + 1).padStart(2, '0')
  const newDay = String(dateObj.getUTCDate()).padStart(2, '0')
  
  return `${newYear}-${newMonth}-${newDay}`
}

export function isOverdue(due: DateString | null, today: DateString): boolean {
  if (due === null) return false
  
  const [dueYear, dueMonth, dueDay] = due.split('-').map(Number)
  const [todayYear, todayMonth, todayDay] = today.split('-').map(Number)
  
  if (dueYear < todayYear) return true
  if (dueYear > todayYear) return false
  if (dueMonth < todayMonth) return true
  if (dueMonth > todayMonth) return false
  return dueDay < todayDay
}

export function formatDue(due: DateString, today: DateString): string {
  const [dueYear, dueMonth, dueDay] = due.split('-').map(Number)
  const [todayYear, todayMonth, todayDay] = today.split('-').map(Number)
  
  // Check if it's the same day
  if (dueYear === todayYear && dueMonth === todayMonth && dueDay === todayDay) {
    return 'Today'
  }
  
  // Check if it's tomorrow
  const tomorrow = addDays(today, 1)
  const [tomorrowYear, tomorrowMonth, tomorrowDay] = tomorrow.split('-').map(Number)
  if (dueYear === tomorrowYear && dueMonth === tomorrowMonth && dueDay === tomorrowDay) {
    return 'Tomorrow'
  }
  
  // Check if it's yesterday
  const yesterday = addDays(today, -1)
  const [yesterdayYear, yesterdayMonth, yesterdayDay] = yesterday.split('-').map(Number)
  if (dueYear === yesterdayYear && dueMonth === yesterdayMonth && dueDay === yesterdayDay) {
    return 'Yesterday'
  }
  
  // Format as day month year
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const monthName = months[dueMonth - 1]
  return `${dueDay} ${monthName} ${dueYear}`
}

export function nextDate(date: DateString, repeat: Repeat): DateString {
  switch (repeat) {
    case 'none':
      return date
    case 'daily':
      return addDays(date, 1)
    case 'weekly':
      return addDays(date, 7)
    case 'weekdays': {
      let next = addDays(date, 1)
      while (true) {
        const [yearStr, monthStr, dayStr] = next.split('-')
        const year = parseInt(yearStr, 10)
        const month = parseInt(monthStr, 10) - 1
        const day = parseInt(dayStr, 10)
        
        const weekday = new Date(Date.UTC(year, month, day)).getUTCDay()
        if (weekday !== 0 && weekday !== 6) { // Not Sunday or Saturday
          return next
        }
        next = addDays(next, 1)
      }
    }
    case 'monthly': {
      const [yearStr, monthStr, dayStr] = date.split('-')
      const year = parseInt(yearStr, 10)
      const month = parseInt(monthStr, 10)
      const day = parseInt(dayStr, 10)
      
      // Get the first day of next month
      let nextMonthYear = year
      let nextMonthMonth = month + 1
      
      if (nextMonthMonth > 12) {
        nextMonthMonth = 1
        nextMonthYear++
      }
      
      // Create a date for the same day in the next month, or the last day of that month if it doesn't exist
      const lastDayOfMonth = new Date(Date.UTC(nextMonthYear, nextMonthMonth, 0)).getUTCDate()
      const finalDay = Math.min(day, lastDayOfMonth)
      
      const monthStrNext = String(nextMonthMonth).padStart(2, '0')
      const dayStrFinal = String(finalDay).padStart(2, '0')
      return `${nextMonthYear}-${monthStrNext}-${dayStrFinal}`
    }
    case 'yearly': {
      const [yearStr, monthStr, dayStr] = date.split('-')
      const year = parseInt(yearStr, 10)
      const month = parseInt(monthStr, 10)
      const day = parseInt(dayStr, 10)
      
      // For yearly, we just increment the year
      const nextYear = year + 1
      
      // If it's Feb 29 and the next year isn't a leap year, use Feb 28
      if (month === 2 && day === 29) {
        const isLeapYear = (nextYear % 4 === 0 && (nextYear % 100 !== 0 || nextYear % 400 === 0))
        if (!isLeapYear) {
          return `${nextYear}-02-28`
        }
      }
      
      return `${nextYear}-${monthStr}-${dayStr}`
    }
  }
}
