// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ExercisePage, type ExercisePageProps } from '../src/exercise/ExercisePage.tsx'
import { logRows, progressRows } from '../src/exercise/views.ts'
import { sampleData, sampleExercises } from './exercise-fixtures.ts'

const d = sampleData()
const row = progressRows(d)[0]
const props = (extra: Partial<ExercisePageProps> = {}): ExercisePageProps => ({
  exercise: sampleExercises()[0], typeName: 'Strength', measures: ['reps'], points: row.points, summary: row.summary, logs: logRows(d, 'squat'),
  today: '2027-01-04', onLog: vi.fn((): boolean => true), onDeleteLog: vi.fn(), ...extra,
})
const h2s = (): (string | null)[] => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('ExercisePage', () => {
  it('heading', () => {
    const { container, rerender } = render(<ExercisePage {...props()} />)
    expect(container.querySelector('section.exercise-page')?.getAttribute('aria-labelledby')).toBe('view-title')
    expect(screen.getByRole('heading', { level: 1, name: 'Chair squat' }).id).toBe('view-title')
    expect(screen.getByText('Type: Strength').className).toBe('subtitle')
    rerender(<ExercisePage {...props({ typeName: '' })} />)
    expect(screen.getByText('No type').className).toBe('subtitle')
  })
  it('how-to', () => {
    const { container, rerender } = render(<ExercisePage {...props()} />)
    const h = screen.getByRole('heading', { level: 2, name: 'How to do it' })
    expect(h.nextElementSibling?.textContent).toBe('Sit down slowly.')
    expect(h.nextElementSibling?.nextElementSibling?.textContent).toBe('Stand up again.')
    rerender(<ExercisePage {...props({ exercise: { ...sampleExercises()[0], howTo: ' \n' } })} />)
    expect(container.querySelector('h2 + p.empty')?.textContent).toBe('No how-to written yet. Add one under Change this exercise.')
  })
  it('progress', () => {
    const { container, rerender } = render(<ExercisePage {...props()} />)
    const h = screen.getByRole('heading', { level: 2, name: 'Progress' })
    expect(h.nextElementSibling?.tagName.toLowerCase()).toBe('svg')
    expect(screen.getByRole('img', { name: 'Best set each day for Chair squat' })).toBeTruthy()
    expect(container.querySelector('svg + p.trend-summary')?.textContent).toBe('From 8 reps on Mon 28 Dec to 12 reps on Mon 4 Jan. Best: 12 reps.')
    rerender(<ExercisePage {...props({ points: [], summary: 'Nothing logged yet.', logs: [] })} />)
    expect(container.querySelector('svg')).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'Progress' }).nextElementSibling?.textContent).toBe('Nothing logged yet.')
  })
  it('log', async () => {
    const onLog = vi.fn((): boolean => true)
    const { container, unmount } = render(<ExercisePage {...props({ onLog })} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Log sets' }).nextElementSibling).toBe(container.querySelector('form.log-form'))
    expect(container.querySelectorAll('fieldset.log-set')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
    await userEvent.type(document.getElementById('log-here-0-reps') as HTMLInputElement, '11')
    await userEvent.click(screen.getByRole('button', { name: 'Save sets' }))
    expect(onLog).toHaveBeenCalledWith({ date: '2027-01-04', exerciseId: 'squat', sets: [{ reps: 11 }] })
    unmount()
    const none = render(<ExercisePage {...props({ measures: [] })} />)
    expect(none.container.querySelector('form')).toBeNull()
    expect(screen.getByText('This exercise has no type, so there is nothing to count. Pick a type under Change this exercise.').className).toBe('empty')
  })
  it('history', async () => {
    const onDeleteLog = vi.fn()
    const { container, rerender } = render(<ExercisePage {...props({ onDeleteLog })} />)
    expect(h2s()).toEqual(['How to do it', 'Progress', 'Log sets', 'History'])
    const rows = Array.from(container.querySelectorAll('ul.log-list > li'))
    expect(rows.map((li) => [li.querySelector('.log-day')?.textContent, li.querySelector('.log-sets')?.textContent])).toEqual([
      ['Mon 4 Jan', '12 reps'], ['Fri 1 Jan', '10 reps / 9 reps'], ['Mon 28 Dec', '8 reps / 8 reps'],
    ])
    const del = screen.getByRole('button', { name: 'Delete the entry for Fri 1 Jan' })
    expect(del.textContent).toBe('Delete')
    expect(del.className).toBe('secondary')
    await userEvent.click(del)
    expect(onDeleteLog).toHaveBeenCalledWith('l2')
    rerender(<ExercisePage {...props({ logs: [] })} />)
    expect(h2s()).toEqual(['How to do it', 'Progress', 'Log sets'])
    expect(container.querySelector('ul.log-list')).toBeNull()
  })
  it('children', () => {
    const { container } = render(<ExercisePage {...props()}><p id="extra">Extra</p></ExercisePage>)
    expect(container.querySelector('section.exercise-page > :last-child')?.id).toBe('extra')
  })
})
