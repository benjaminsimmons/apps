// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dueReminders, lookFrom } from '../src/planner/dueReminders.ts'
import { googleCalendarUrl } from '../src/planner/googleCalendar.ts'
import { LAST_LOOK, ReminderAlerts } from '../src/planner/ReminderAlerts.tsx'
import { ReminderHint } from '../src/planner/ReminderHint.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

// "Planner: reminders that alert you by themselves": while Planner is open, and one tap to Google Calendar.
const at = (remind: string | null, extra = {}) => sampleTask('a', 'shop', { title: 'Ring the plumber', remind, ...extra })

describe('googleCalendarUrl', () => {
  it('fills in the name, time and repeat, and never the notes', () => {
    const url = new URL(googleCalendarUrl(at('2027-01-04T23:50', { repeat: 'weekly', notes: 'private' }), 'Australia/Brisbane')!)
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      action: 'TEMPLATE', text: 'Ring the plumber', dates: '20270104T235000/20270105T000500', ctz: 'Australia/Brisbane', recur: 'RRULE:FREQ=WEEKLY',
    })
    expect(new URL(googleCalendarUrl(at('2027-01-04T09:00'), 'UTC')!).searchParams.has('recur')).toBe(false)
    expect(googleCalendarUrl(at(null), 'UTC')).toBeNull()
  })
})

describe('dueReminders', () => {
  it('finds reminders since the last look, not finished or deleted ones', () => {
    const data = sampleData([at('2027-01-04T09:00'), { ...at('2027-01-04T08:00'), id: 'b' }, { ...at('2027-01-04T07:00'), id: 'c' }, { ...at('2027-01-04T09:00', { done: true }), id: 'd' },
      { ...at('2027-01-04T09:00', { deleted: true }), id: 'e' }, { ...at('2027-01-04T09:01'), id: 'f' }])
    expect(dueReminders(data, '2027-01-04T07:00', '2027-01-04T09:00').map((t) => t.id)).toEqual(['b', 'a'])
  })
  it('looks back a day at most, and a first look starts now', () => {
    const now = new Date(2027, 0, 4, 9, 0)
    expect(lookFrom(null, now)).toBe('2027-01-04T09:00')
    expect(lookFrom('nonsense', now)).toBe('2027-01-04T09:00')
    expect(lookFrom('2027-01-04T08:00', now)).toBe('2027-01-04T08:00')
    expect(lookFrom('2026-12-01T08:00', now)).toBe('2027-01-03T09:00')
  })
})

describe('ReminderAlerts', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 4, 8, 59, 50)); localStorage.clear() })
  afterEach(() => { vi.useRealTimers() })
  it('alerts once when the time comes, opens the task, and forgets it once it is done', () => {
    const onOpen = vi.fn()
    const onNotify = vi.fn()
    const task = at('2027-01-04T09:00')
    const { rerender } = render(<ReminderAlerts data={sampleData([task])} loaded={true} onOpen={onOpen} onNotify={onNotify} />)
    expect(screen.queryByRole('alert')).toBeNull()
    act(() => { vi.advanceTimersByTime(15_000) })
    expect(screen.getByRole('alert').textContent).toContain('09:00 Ring the plumber')
    act(() => { vi.advanceTimersByTime(120_000) })
    expect(onNotify).toHaveBeenCalledTimes(1)
    rerender(<ReminderAlerts data={sampleData([{ ...task, done: true }])} loaded={true} onOpen={onOpen} onNotify={onNotify} />)
    expect(screen.queryByRole('alert')).toBeNull()
    rerender(<ReminderAlerts data={sampleData([task])} loaded={true} onOpen={onOpen} onNotify={onNotify} />)
    fireEvent.click(screen.getByRole('button', { name: 'Open: Ring the plumber' }))
    expect(onOpen).toHaveBeenCalledWith('a')
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('shows one missed while Planner was closed, after loading, and Dismiss puts it away', () => {
    localStorage.setItem(LAST_LOOK, '2027-01-03T20:00')
    const data = sampleData([at('2027-01-03T21:00')])
    const { rerender } = render(<ReminderAlerts data={sampleData([])} loaded={false} onOpen={vi.fn()} onNotify={vi.fn()} />)
    expect(localStorage.getItem(LAST_LOOK), 'not looked before the tasks load').toBe('2027-01-03T20:00')
    rerender(<ReminderAlerts data={data} loaded={true} onOpen={vi.fn()} onNotify={vi.fn()} />)
    expect(screen.getByRole('alert').textContent).toContain('21:00 Ring the plumber')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss: Ring the plumber' }))
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('ReminderHint', () => {
  it('offers notifications only until the browser has an answer', async () => {
    render(<ReminderHint permission={{ current: () => 'default', ask: async () => 'granted' }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Alert me on this device as well' }))
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText(/alerts you then if it is open/)).toBeTruthy()
  })
})
