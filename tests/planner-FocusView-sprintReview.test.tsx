// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FocusView } from '../src/planner/FocusView.tsx'
import { sampleData } from './planner-fixtures.ts'

const at = '2027-01-01T00:00:00.000Z'
const plans = () => {
  const d = sampleData()
  d.settings = { extras: true }
  d.plans = [
    { id: 'old', name: 'Winter', goal: '', start: '2027-01-04', end: '2027-01-15', finished: true, carried: [], updatedAt: at },
    { id: 'now', name: 'Autumn', goal: '', start: '2027-03-01', end: '2027-03-12', finished: false, updatedAt: at },
  ]
  return d
}

describe('FocusView: sprint review links', () => {
  it('sprint-review ("Planner: a sprint review page for a Focus plan"): a finished plan\'s name opens its review in App Builder, and an open plan links its review so far', () => {
    render(<FocusView data={plans()} today="2027-03-02" onAddPlan={vi.fn(() => true)} onFinish={vi.fn()} onToggle={vi.fn()} onImportant={vi.fn()} onOpen={vi.fn()} />)
    const finished = screen.getByRole('link', { name: 'Winter: sprint review in App Builder' })
    expect(finished.getAttribute('href')).toBe('#/builder/sprint-review/old')
    expect(finished.textContent).toBe('Winter')
    expect(finished.closest('li')?.textContent).toBe('Winter: 0 of 0 done')
    const open = screen.getByRole('link', { name: 'Sprint review so far in App Builder: Autumn' })
    expect(open.getAttribute('href')).toBe('#/builder/sprint-review/now')
    expect(open.textContent).toBe('Sprint review so far in App Builder')
    expect(open.closest('p')?.nextElementSibling?.textContent).toBe('Finish this plan')
  })
})
