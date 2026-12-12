import { describe, expect, it } from 'vitest'
import { addDays, formatDue, isOverdue, isValidDate, todayString, nextDate } from '../src/planner/dates.ts'
import * as shared from '../src/shared/dates.ts'

describe('dates', () => {
  it('re-exports', () => {
    expect(isValidDate).toBe(shared.isValidDate)
    expect(todayString).toBe(shared.todayString)
    expect(addDays).toBe(shared.addDays)
    expect(addDays('2027-02-27', 2)).toBe('2027-03-01')
  })
  it('overdue', () => {
    expect(isOverdue('2027-03-03', '2027-03-04')).toBe(true)
    expect(isOverdue('2026-12-31', '2027-01-01')).toBe(true)
    expect(isOverdue('2027-03-04', '2027-03-04')).toBe(false)
    expect(isOverdue('2027-03-05', '2027-03-04')).toBe(false)
    expect(isOverdue(null, '2027-03-04')).toBe(false)
  })
  it('format-relative', () => {
    expect(formatDue('2027-03-04', '2027-03-04')).toBe('Today')
    expect(formatDue('2027-03-05', '2027-03-04')).toBe('Tomorrow')
    expect(formatDue('2027-03-03', '2027-03-04')).toBe('Yesterday')
    expect(formatDue('2027-01-01', '2026-12-31')).toBe('Tomorrow')
  })
  it('format-absolute', () => {
    expect(formatDue('2027-03-04', '2026-12-09')).toBe('4 Mar 2027')
    expect(formatDue('2026-12-25', '2026-12-09')).toBe('25 Dec 2026')
    expect(formatDue('2026-01-10', '2026-12-09')).toBe('10 Jan 2026')
  })
  it('next-simple', () => {
    expect(nextDate('2027-12-31', 'daily')).toBe('2028-01-01')
    expect(nextDate('2027-03-04', 'weekly')).toBe('2027-03-11')
    expect(nextDate('2027-03-04', 'none')).toBe('2027-03-04')
  })
  it('next-weekdays', () => {
    expect(nextDate('2027-03-05', 'weekdays')).toBe('2027-03-08')
    expect(nextDate('2027-03-06', 'weekdays')).toBe('2027-03-08')
    expect(nextDate('2027-03-07', 'weekdays')).toBe('2027-03-08')
    expect(nextDate('2027-03-08', 'weekdays')).toBe('2027-03-09')
  })
  it('next-monthly', () => {
    expect(nextDate('2027-01-31', 'monthly')).toBe('2027-02-28')
    expect(nextDate('2027-12-15', 'monthly')).toBe('2028-01-15')
    expect(nextDate('2028-01-31', 'monthly')).toBe('2028-02-29')
  })
  it('next-yearly', () => {
    expect(nextDate('2028-02-29', 'yearly')).toBe('2029-02-28')
    expect(nextDate('2027-06-01', 'yearly')).toBe('2028-06-01')
  })
})
