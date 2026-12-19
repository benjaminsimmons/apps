import { describe, expect, it } from 'vitest'
import { addDays, formatDue, isOverdue, isValidDate, todayString, nextDate, isRepeatRule, repeatText } from '../src/planner/dates.ts'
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
  it('next-custom', () => {
    expect(nextDate('2027-03-01', 'custom', { every: 10, unit: 'days' })).toBe('2027-03-11')
    expect(nextDate('2027-01-31', 'custom', { every: 1, unit: 'months' })).toBe('2027-02-28')
    expect(nextDate('2027-11-15', 'custom', { every: 3, unit: 'months' })).toBe('2028-02-15')
    expect(nextDate('2028-02-29', 'custom', { every: 1, unit: 'years' })).toBe('2029-02-28')
    expect(nextDate('2027-03-02', 'custom', { every: 2, unit: 'weeks', days: [] })).toBe('2027-03-16')
    expect(nextDate('2027-03-02', 'custom', { every: 3, unit: 'weeks' })).toBe('2027-03-23')
    expect(nextDate('2027-03-02', 'custom')).toBe('2027-03-02')
  })
  it('next-custom-weekdays', () => {
    // 1 March 2027 is a Monday.
    const mwf = { every: 1, unit: 'weeks' as const, days: [1, 3, 5] }
    expect(nextDate('2027-03-01', 'custom', mwf)).toBe('2027-03-03')
    expect(nextDate('2027-03-05', 'custom', mwf)).toBe('2027-03-08')
    expect(nextDate('2027-03-05', 'custom', { ...mwf, every: 2 })).toBe('2027-03-15')
    const weekend = { every: 2, unit: 'weeks' as const, days: [7, 1, 6] }
    expect(nextDate('2027-03-06', 'custom', weekend)).toBe('2027-03-07')
    expect(nextDate('2027-03-07', 'custom', weekend)).toBe('2027-03-15')
  })
  it('is-repeat-rule', () => {
    expect(isRepeatRule({ every: 1, unit: 'days' })).toBe(true)
    expect(isRepeatRule({ every: 99, unit: 'weeks', days: [1, 7] })).toBe(true)
    for (const bad of [null, 'weekly', {}, { every: 0, unit: 'days' }, { every: 100, unit: 'days' }, { every: 1.5, unit: 'days' },
      { every: 1, unit: 'hours' }, { every: 1, unit: 'weeks', days: [0] }, { every: 1, unit: 'weeks', days: [8] }, { every: 1, unit: 'weeks', days: 'Mon' }])
      expect(isRepeatRule(bad), JSON.stringify(bad)).toBe(false)
  })
  it('repeat-text', () => {
    expect(repeatText({ every: 1, unit: 'days' })).toBe('Every day')
    expect(repeatText({ every: 3, unit: 'months' })).toBe('Every 3 months')
    expect(repeatText({ every: 2, unit: 'weeks', days: [7, 1, 6] })).toBe('Every 2 weeks on Mon, Sat, Sun')
    expect(repeatText({ every: 1, unit: 'weeks', days: [] })).toBe('Every week')
  })
})
