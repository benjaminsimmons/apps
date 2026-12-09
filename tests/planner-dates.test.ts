import { describe, expect, it } from 'vitest'
import { addDays, formatDue, isOverdue, isValidDate, todayString, nextDate } from '../src/planner/dates.ts'

describe('dates', () => {
  it('valid-date-format', () => {
    expect(isValidDate('2027-03-04')).toBe(true)
    for (const v of ['2027-3-4', '04/03/2027', '', '2027-03-04T00:00', ' 2027-03-04', '20270304']) expect(isValidDate(v)).toBe(false)
  })
  it('valid-date-real-day', () => {
    expect(isValidDate('2028-02-29')).toBe(true)
    expect(isValidDate('2027-12-31')).toBe(true)
    for (const v of ['2027-02-29', '2027-04-31', '2027-13-01', '2027-00-10', '2027-01-00', '2027-01-32']) expect(isValidDate(v)).toBe(false)
  })
  it('today-local', () => {
    expect(todayString(new Date(2027, 2, 4, 23, 59))).toBe('2027-03-04')
    expect(todayString(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01')
    expect(todayString()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
  it('add-days', () => {
    expect(addDays('2027-02-27', 2)).toBe('2027-03-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2027-04-03', 1)).toBe('2027-04-04')
    expect(addDays('2027-10-02', 30)).toBe('2027-11-01')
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
