import { describe, expect, it } from 'vitest'
import { readTask, whenText } from '../src/planner/readTask.ts'

// 30 December 2026 is a Wednesday, 10 in the morning.
const NOW = new Date(2026, 11, 30, 10, 0)
const read = (text: string) => readTask(text, NOW)
const day = (text: string) => read(text)?.due

describe('readTask', () => {
  it('a day and a time', () => {
    expect(read('call the dentist Friday 3pm')).toEqual({ title: 'call the dentist', due: '2027-01-01', remind: '2027-01-01T15:00' })
    expect(read('call the dentist at 3:30 pm on Friday')).toEqual({ title: 'call the dentist', due: '2027-01-01', remind: '2027-01-01T15:30' })
    expect(read('Lunch tomorrow at noon.')).toEqual({ title: 'Lunch', due: '2026-12-31', remind: '2026-12-31T12:00' })
    expect(read('Stretch 12am')?.remind).toBe('2026-12-31T00:00')
  })
  it('days', () => {
    expect(['today', 'tonight', 'tomorrow', 'next week', 'in 3 days', 'in two weeks', 'next month'].map((d) => day('Do it ' + d)))
      .toEqual(['2026-12-30', '2026-12-30', '2026-12-31', '2027-01-06', '2027-01-02', '2027-01-13', '2027-01-30'])
    expect(['Wednesday', 'thu', 'by Monday', 'next Monday', 'next Friday', 'this Saturday', 'on sun'].map((d) => day('Do it ' + d)))
      .toEqual(['2027-01-06', '2026-12-31', '2027-01-04', '2027-01-04', '2027-01-08', '2027-01-02', '2027-01-03'])
    expect(['5 Jan', '5th of January', 'Jan 5th', '1 Dec', '31 Dec', '5 January 2028', 'by 5/1', '5/1/2028'].map((d) => day('Do it ' + d)))
      .toEqual(['2027-01-05', '2027-01-05', '2027-01-05', '2027-12-01', '2026-12-31', '2028-01-05', '2027-01-05', '2028-01-05'])
  })
  it('a time alone is today, or tomorrow once it has passed', () => {
    expect(read('Ring the plumber 4pm')).toEqual({ title: 'Ring the plumber', due: '2026-12-30', remind: '2026-12-30T16:00' })
    expect(read('Ring the plumber 9:30')).toEqual({ title: 'Ring the plumber', due: '2026-12-31', remind: '2026-12-31T09:30' })
  })
  it('repeats', () => {
    expect(read('water the plants every Monday')).toEqual({ title: 'water the plants', due: '2027-01-04', repeat: 'weekly' })
    expect(read('Take a tablet every day at 8am')).toEqual({ title: 'Take a tablet', due: '2026-12-31', remind: '2026-12-31T08:00', repeat: 'daily' })
    expect(read('Swim every Monday, Wednesday and Friday')).toEqual({
      title: 'Swim', due: '2026-12-30', repeat: 'custom', repeatRule: { every: 1, unit: 'weeks', days: [1, 3, 5] },
    })
    expect(read('Bins every other week')).toEqual({ title: 'Bins', due: '2026-12-30', repeat: 'custom', repeatRule: { every: 2, unit: 'weeks' } })
    expect(read('Pay rent every month on 5 Jan')).toEqual({ title: 'Pay rent', due: '2027-01-05', repeat: 'monthly' })
    expect(readTask('Stand up every weekday', new Date(2027, 0, 2, 10))).toEqual({ title: 'Stand up', due: '2027-01-04', repeat: 'weekdays' })
  })
  it('phrases around a day', () => {
    expect(read('Dinner sat 7pm')).toEqual({ title: 'Dinner', due: '2027-01-02', remind: '2027-01-02T19:00' })
    expect(read('Rent on the 5th of March')).toEqual({ title: 'Rent', due: '2027-03-05' })
    expect(read('Physio Friday 8 January')).toEqual({ title: 'Physio', due: '2027-01-08' })
    expect(read('Report by 5pm Friday')).toEqual({ title: 'Report', due: '2027-01-01', remind: '2027-01-01T17:00' })
    expect(read('Turn the heating on tomorrow')).toEqual({ title: 'Turn the heating on', due: '2026-12-31' })
    expect(['the day after tomorrow', 'in 180 days', 'in 20 weeks', 'in 2 months'].map((d) => day('Do it ' + d))).toEqual(['2027-01-01', '2027-06-28', '2027-05-19', '2027-02-28'])
    expect(read('Bins every other Tuesday')).toEqual({ title: 'Bins', due: '2027-01-05', repeat: 'custom', repeatRule: { every: 2, unit: 'weeks', days: [2] } })
    expect(read('Bins every second week')?.repeatRule).toEqual({ every: 2, unit: 'weeks' })
  })
  it('leaves a phrase whole when cutting the day would break it', () => {
    for (const t of ['Prepare for Friday', 'Pay before Friday', 'Lunch from 12pm to 1pm Friday', 'Call in 0 days', 'Sit in the sun 3pm', 'Meet every 3rd Friday',
      'Book Good Friday', 'Watch Freaky Friday', 'Shop for Black Friday 9am']) expect(read(t), t).toBeNull()
  })
  it('leaves ordinary words alone', () => {
    for (const t of ['Sunday roast', 'Buy milk', 'Sit in the sun', 'Read chapter 3', 'Buy 2', 'Cut 1/2', 'Plan the March trip', 'Tomorrow', 'Friday 3pm', '',
      'Buy a 9:75 bolt', 'Meet at 25:00', 'Pay 31 February', 'Someday', 'Fix every day-old bug', 'Book flight QF12', 'Watch 13pm']) expect(read(t), t).toBeNull()
  })
  it('in words', () => {
    const words = (t: string) => whenText(read(t)!, '2026-12-30')
    expect(words('x Friday 3pm')).toBe('Due Fri 1 Jan 2027, reminder 15:00')
    expect(words('x tomorrow')).toBe('Due tomorrow')
    expect(words('x every Monday')).toBe('Due Mon 4 Jan 2027, every week')
    expect(words('x every Monday and Friday')).toBe('Due Fri 1 Jan 2027, every week on Mon, Fri')
  })
})
