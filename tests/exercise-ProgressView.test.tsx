// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProgressView } from '../src/exercise/ProgressView.tsx'
import { progressRows } from '../src/exercise/views.ts'
import { sampleData } from './exercise-fixtures.ts'

describe('ProgressView', () => {
  it('heading', () => {
    render(<ProgressView rows={progressRows(sampleData())} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Progress' }).id).toBe('view-title')
    expect(screen.getByText('Your best set each day, for every exercise you have logged.').className).toBe('subtitle')
  })
  it('empty', () => {
    const { container } = render(<ProgressView rows={[]} />)
    expect(screen.getByText('Nothing logged yet. Log your sets from the Today page, and your progress shows here.').className).toBe('empty')
    expect(container.querySelector('ul')).toBeNull()
  })
  it('rows', () => {
    const { container } = render(<ProgressView rows={progressRows(sampleData())} />)
    const items = Array.from(container.querySelectorAll('ul.progress-list > li'))
    expect(items.map((li) => li.querySelector('h2 > a')?.textContent)).toEqual(['Chair squat', 'Plank on the knees'])
    expect(items[0].querySelector('h2 > a')?.getAttribute('href')).toBe('#/exercise/library/squat')
    expect(items[0].querySelector('h2 + svg.trend')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Best set each day for Chair squat' })).toBeTruthy()
    expect(items.map((li) => li.querySelector('svg + p.trend-summary')?.textContent)).toEqual([
      'From 8 reps on Mon 28 Dec to 12 reps on Mon 4 Jan. Best: 12 reps.', 'Logged once: 25 s on Mon 4 Jan.',
    ])
  })
})
