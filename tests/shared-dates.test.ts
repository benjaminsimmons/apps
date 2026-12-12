import { describe, expect, it } from 'vitest'
import { addDays, dayLabel, isValidDate, todayString, dayOfWeek } from '../src/shared/dates.ts'

describe('shared dates', () => {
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
  it('day-label', () => {
    expect(dayLabel('2027-01-22')).toBe('Fri 22 Jan')
    expect(dayLabel('2027-01-03')).toBe('Sun 3 Jan')
    expect(dayLabel('2027-12-04')).toBe('Sat 4 Dec')
    expect(dayLabel('2028-02-29')).toBe('Tue 29 Feb')
  })
  it('day-label-invalid', () => {
    for (const v of ['2027-02-30', '22 Jan', '']) expect(() => dayLabel(v)).toThrow('Invalid date format')
  })
  it('day-of-week', () => {
    expect(dayOfWeek('2027-01-04')).toBe(1)
    expect(dayOfWeek('2027-01-03')).toBe(0)
    expect(dayOfWeek('2027-01-09')).toBe(6)
  })
})
