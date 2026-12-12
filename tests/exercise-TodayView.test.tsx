// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TodayView, type TodayViewProps } from '../src/exercise/TodayView.tsx'
import { todayItems } from '../src/exercise/views.ts'
import { sampleData } from './exercise-fixtures.ts'

const props = (extra: Partial<TodayViewProps> = {}): TodayViewProps => ({
  today: '2027-01-04', items: todayItems(sampleData(), '2027-01-04'), planInUse: true, onLog: vi.fn((): boolean => true), ...extra,
})
const CAUTION = 'Stop if anything hurts. Check with your doctor before starting a new exercise routine.'

describe('TodayView', () => {
  it('section', () => {
    const { container } = render(<TodayView {...props()} />)
    expect(container.querySelector('section.today')?.getAttribute('aria-labelledby')).toBe('view-title')
    expect(screen.getByRole('heading', { level: 1, name: 'Today' }).id).toBe('view-title')
    expect(screen.getByText('Mon 4 Jan').className).toBe('subtitle')
  })
  it('no-plan', () => {
    const { container } = render(<TodayView {...props({ items: [], planInUse: false })} />)
    expect(screen.getByText('No plan in use yet.').className).toBe('empty')
    const link = screen.getByRole('link', { name: 'Start from a template' })
    expect(link.getAttribute('href')).toBe('#/exercise/templates')
    expect(link.parentElement?.textContent).toBe('Start from a template or make your own plan.')
    expect(screen.getByRole('link', { name: 'make your own plan' }).getAttribute('href')).toBe('#/exercise/plans')
    expect(container.querySelector('ul')).toBeNull()
  })
  it('rest-day', () => {
    render(<TodayView {...props({ items: [] })} />)
    expect(screen.getByText('Nothing planned for today. Enjoy the rest.').className).toBe('empty')
    expect(screen.getByRole('link', { name: 'See your plans' }).getAttribute('href')).toBe('#/exercise/plans')
    expect(screen.queryByRole('link', { name: 'Start from a template' })).toBeNull()
  })
  it('list', () => {
    const { container } = render(<TodayView {...props()} />)
    const rows = Array.from(container.querySelectorAll('ul.today-items > li > div.today-row'))
    expect(rows.map((r) => r.querySelector('a.today-name')?.textContent)).toEqual(['Chair squat', 'Plank on the knees'])
    expect(rows[0].querySelector('a.today-name')?.getAttribute('href')).toBe('#/exercise/library/squat')
    expect(rows.map((r) => r.querySelector('.today-target')?.textContent)).toEqual(['2 sets of 10 reps', '2 sets of 20 s'])
    expect(rows.map((r) => r.querySelector('.today-done')?.textContent)).toEqual(['Done: 1 set, best 12 reps', 'Done: 2 sets, best 25 s'])
    const log = screen.getByRole('button', { name: 'Log Chair squat' })
    expect(log.textContent).toBe('Log')
    expect(log.className).toBe('secondary')
    expect(log.getAttribute('type')).toBe('button')
    expect(log.getAttribute('aria-expanded')).toBe('false')
    const fresh = todayItems(sampleData(), '2027-01-11')
    const r2 = render(<TodayView {...props({ today: '2027-01-11', items: fresh })} />)
    expect(r2.container.querySelector('.today-done')).toBeNull()
  })
  it('log-open', async () => {
    const { container } = render(<TodayView {...props()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Log Chair squat' }))
    const first = container.querySelectorAll('ul.today-items > li')[0]
    expect(first.querySelector(':scope > div.today-row + form.log-form')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Log Chair squat' }).getAttribute('aria-expanded')).toBe('true')
    expect((document.getElementById('log-0-0-reps') as HTMLInputElement).value).toBe('10')
    expect((document.getElementById('log-0-date') as HTMLInputElement).value).toBe('2027-01-04')
    await userEvent.click(screen.getByRole('button', { name: 'Log Plank on the knees' }))
    expect(container.querySelectorAll('form.log-form')).toHaveLength(1)
    expect((document.getElementById('log-1-1-seconds') as HTMLInputElement).value).toBe('20')
    await userEvent.click(screen.getByRole('button', { name: 'Log Plank on the knees' }))
    expect(container.querySelector('form.log-form')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Log Chair squat' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(container.querySelector('form.log-form')).toBeNull()
  })
  it('log-save', async () => {
    const onLog = vi.fn((): boolean => false)
    const { container, unmount } = render(<TodayView {...props({ onLog })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Log Chair squat' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save sets' }))
    expect(onLog).toHaveBeenCalledWith({ date: '2027-01-04', exerciseId: 'squat', sets: [{ reps: 10 }, { reps: 10 }] })
    expect(container.querySelector('form.log-form')).toBeTruthy()
    unmount()
    const ok = render(<TodayView {...props()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Log Chair squat' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save sets' }))
    expect(ok.container.querySelector('form.log-form')).toBeNull()
  })
  it('caution', () => {
    const { container, unmount } = render(<TodayView {...props()} />)
    expect(container.querySelector('section.today > p.caution:last-child')?.textContent).toBe(CAUTION)
    unmount()
    const empty = render(<TodayView {...props({ items: [], planInUse: false })} />)
    expect(empty.container.querySelector('section.today > p.caution:last-child')?.textContent).toBe(CAUTION)
  })
})
