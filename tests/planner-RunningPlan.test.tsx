// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RunningPlan } from '../src/planner/RunningPlan.tsx'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const at = '2027-03-01T00:00:00.000Z'
const withPlans = (extras: boolean, count = 2): PlannerData => {
  const d = sampleData([sampleTask('p', 'tasks', { focusId: 'p1', done: true }), sampleTask('q', 'tasks', { focusId: 'p1' })])
  d.settings = { ...d.settings, extras }
  d.plans = [
    { id: 'p1', name: 'Probiotic sprint', goal: '', start: '2027-03-01', end: '2027-03-14', finished: false, updatedAt: at },
    { id: 'p2', name: 'Config sprint', goal: '', start: '2027-03-02', end: '2027-03-03', finished: false, updatedAt: at },
  ].slice(0, count)
  return d
}

describe('RunningPlan', () => {
  it('pick-opens-plan', async () => {
    localStorage.clear()
    window.location.hash = ''
    const heard = vi.fn()
    window.addEventListener('planner-running-plan', heard)
    render(<RunningPlan data={withPlans(true)} today="2027-03-02" />)
    await userEvent.selectOptions(screen.getByLabelText('Focus plan to show'), 'p2')
    expect(heard).toHaveBeenCalledTimes(1)
    expect(window.location.hash).toBe('#/planner/focus')
    window.removeEventListener('planner-running-plan', heard)
    localStorage.clear()
  })
  it('none', () => {
    const { container } = render(<RunningPlan data={withPlans(false)} today="2027-03-02" />)
    expect(container.innerHTML).toBe('')
    const noPlans = render(<RunningPlan data={withPlans(true, 0)} today="2027-03-02" />)
    expect(noPlans.container.innerHTML).toBe('')
  })
  it('running-plan', async () => {
    localStorage.clear()
    const onPick = vi.fn()
    const { container } = render(<RunningPlan data={withPlans(true)} today="2027-03-02" onPick={onPick} />)
    const box = container.firstElementChild as HTMLElement
    expect(box.className).toBe('running-plan')
    expect(box.querySelector('a.plan-link')?.getAttribute('href')).toBe('#/planner/focus')
    expect(box.querySelector('.plan-facts')?.textContent).toBe('12 days left · 1 of 2 tasks done')
    await userEvent.selectOptions(screen.getByLabelText('Focus plan to show'), 'p2')
    expect(box.querySelector('.name')?.textContent).toBe('Config sprint')
    expect(localStorage.getItem('planner-running-plan')).toBe('p2')
    expect(window.location.hash).toBe('#/planner/focus')
    expect(onPick).toHaveBeenCalledTimes(1)
    await userEvent.click(box.querySelector('a.plan-link') as HTMLElement)
    expect(onPick).toHaveBeenCalled()
    localStorage.clear()
  })
  it('always-picks', () => {
    localStorage.clear()
    const { container } = render(<RunningPlan data={withPlans(true, 1)} today="2027-02-27" />)
    const pick = screen.getByLabelText('Focus plan to show') as HTMLSelectElement
    expect([pick.id, pick.value]).toEqual(['running-plan', 'p1'])
    expect(Array.from(pick.options).map((o) => o.textContent)).toEqual(['Probiotic sprint (starts 1 Mar)'])
    expect(container.querySelector('.plan-facts')?.textContent).toBe('Starts 1 Mar · 1 of 2 tasks done')
  })
})
