// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dueReminders } from '../src/planner/dueReminders.ts'
import { googleCalendarUrl } from '../src/planner/googleCalendar.ts'
import { ReminderAlerts } from '../src/planner/ReminderAlerts.tsx'
import { REMINDER_MEMORY, waitingReminders } from '../src/planner/reminderMemory.ts'
import { ReminderHint } from '../src/planner/ReminderHint.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

// "Planner: reminders that alert you by themselves": while Planner is open, and one tap to Google Calendar.
const at = (remind: string | null, extra = {}) => sampleTask('a', 'shop', { title: 'Ring the plumber', remind, ...extra })

describe('googleCalendarUrl', () => {
  it('fills in the name, time and repeat, and never the notes', () => {
    const url = new URL(googleCalendarUrl(at('2027-01-04T23:50', { repeat: 'weekly', notes: 'private' }), 'Australia/Sydney')!)
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      action: 'TEMPLATE', text: 'Ring the plumber', dates: '20270104T235000/20270105T000500', ctz: 'Australia/Sydney', recur: 'RRULE:FREQ=WEEKLY',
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
  it('waitingReminders looks back a day at most, never before the first look, and leaves out what was dealt with', () => {
    const now = new Date(2027, 0, 4, 9, 0)
    const data = sampleData([at('2027-01-03T08:00'), { ...at('2027-01-03T20:00'), id: 'b' }, { ...at('2027-01-04T08:00'), id: 'c' }])
    const ids = (since: string, handled: string[] = []) => waitingReminders(data, { since, handled, notified: [] }, now).map((t) => t.id)
    expect(ids('2026-12-01T08:00')).toEqual(['b', 'c'])
    expect(ids('2027-01-04T07:00')).toEqual(['c'])
    expect(ids('2026-12-01T08:00', ['b@2027-01-03T20:00'])).toEqual(['c'])
    expect(ids('2026-12-01T08:00', ['b@2027-01-03T19:00']), 'moved to another time since').toEqual(['b', 'c'])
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
  const used = () => localStorage.setItem(REMINDER_MEMORY, JSON.stringify({ since: '2027-01-01T08:00', handled: [], notified: [] }))
  it('shows one missed while Planner was closed until it is dismissed, also after a reload, and notifies once', () => {
    used()
    const onNotify = vi.fn()
    const alerts = () => render(<ReminderAlerts data={sampleData([at('2027-01-03T21:00')])} loaded={true} onOpen={vi.fn()} onNotify={onNotify} />)
    const first = alerts()
    expect(screen.getByRole('alert').textContent).toContain('21:00 Ring the plumber')
    first.unmount()
    const second = alerts()
    expect(screen.getByRole('alert').textContent, 'a reload does not lose it').toContain('21:00 Ring the plumber')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss: Ring the plumber' }))
    expect(screen.queryByRole('alert')).toBeNull()
    second.unmount()
    alerts()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(onNotify).toHaveBeenCalledTimes(1)
  })
  it('shows one that arrives from another device after its time', () => {
    used()
    const show = (tasks: ReturnType<typeof at>[], loaded = true) => <ReminderAlerts data={sampleData(tasks)} loaded={loaded} onOpen={vi.fn()} onNotify={vi.fn()} />
    const { rerender } = render(show([], false))
    rerender(show([]))
    act(() => { vi.advanceTimersByTime(60_000) })
    expect(screen.queryByRole('alert')).toBeNull()
    rerender(show([at('2027-01-04T08:30')]))
    expect(screen.getByRole('alert').textContent).toContain('08:30 Ring the plumber')
  })
  it('a browser used for the first time shows none from before', () => {
    render(<ReminderAlerts data={sampleData([at('2027-01-04T08:30')])} loaded={true} onOpen={vi.fn()} onNotify={vi.fn()} />)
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
