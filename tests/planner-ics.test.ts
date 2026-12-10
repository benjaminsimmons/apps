import { describe, expect, it } from 'vitest'
import { icsText, reminderIcs } from '../src/planner/ics.ts'
import { sampleTask } from './planner-fixtures.ts'

const now = new Date('2027-03-02T09:30:15.123Z')
describe('planner ics', () => {
  it('escape', () => {
    expect(icsText('a;b,c\\d\ne')).toBe('a\\;b\\,c\\\\d\\ne')
  })
  it('no-reminder', () => {
    expect(reminderIcs(sampleTask('a', 'tasks'), now)).toBeNull()
  })
  it('lines', () => {
    const t = sampleTask('t1', 'tasks', { title: 'Pay rent, today', remind: '2027-03-04T08:05' })
    expect(reminderIcs(t, now)).toBe(
      ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Apps//Planner//EN', 'BEGIN:VEVENT', 'UID:t1@planner',
        'DTSTAMP:20270302T093015Z', 'DTSTART:20270304T080500', 'DURATION:PT15M', 'SUMMARY:Pay rent\\, today',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Pay rent\\, today', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
      ].join('\r\n'),
    )
    const withNotes = reminderIcs({ ...t, notes: 'Ring first', repeat: 'monthly' }, now) ?? ''
    expect(withNotes).toContain('DURATION:PT15M\r\nRRULE:FREQ=MONTHLY\r\nSUMMARY:Pay rent\\, today\r\nDESCRIPTION:Ring first\r\nBEGIN:VALARM')
  })
  it('repeat-rules', () => {
    const base = sampleTask('t', 'tasks', { remind: '2027-03-04T08:05' })
    const rule = (r: 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly') => /RRULE:([^\r]*)/.exec(reminderIcs({ ...base, repeat: r }, now) ?? '')?.[1]
    expect(rule('daily')).toBe('FREQ=DAILY')
    expect(rule('weekdays')).toBe('FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR')
    expect(rule('weekly')).toBe('FREQ=WEEKLY')
    expect(rule('monthly')).toBe('FREQ=MONTHLY')
    expect(rule('yearly')).toBe('FREQ=YEARLY')
  })
})
