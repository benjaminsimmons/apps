// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RunningPlan } from '../src/planner/RunningPlan.tsx'
import { deletePlan } from '../src/planner/focus.ts'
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
    expect(box.querySelector('.plan-facts')?.textContent).toBe('1 of 2 done · 12 days left')
    await userEvent.selectOptions(screen.getByLabelText('Focus plan to show'), 'p2')
    expect(box.querySelector('.name')?.textContent).toBe('Config sprint')
    expect(localStorage.getItem('planner-running-plan')).toBe('p2')
    expect(window.location.hash).toBe('#/planner/focus')
    expect(onPick).toHaveBeenCalledTimes(1)
    await userEvent.click(box.querySelector('a.plan-link') as HTMLElement)
    expect(onPick).toHaveBeenCalled()
    localStorage.clear()
  })
  it('one-plan: with one plan open there is nothing to choose, and a plan not started says when it starts', () => {
    localStorage.clear()
    const { container } = render(<RunningPlan data={withPlans(true, 1)} today="2027-02-27" />)
    expect(screen.queryByLabelText('Focus plan to show')).toBeNull()
    expect(container.textContent).toBe('Focus planProbiotic sprint1 of 2 done · starts 1 Mar')
    expect((container.querySelector('.plan-bar > span') as HTMLElement).style.width).toBe('50%')
  })
  it('deleted: when the plan chosen is deleted, the box shows another open plan, or goes when there is none', () => {
    localStorage.setItem('planner-running-plan', 'p2')
    const now = new Date('2027-03-02T09:00:00Z')
    const both = withPlans(true)
    const { container, rerender } = render(<RunningPlan data={both} today="2027-03-02" />)
    expect(container.querySelector('.name')?.textContent).toBe('Config sprint')
    const one = deletePlan(both, 'p2', now)
    rerender(<RunningPlan data={one} today="2027-03-02" />)
    expect(container.querySelector('.name')?.textContent).toBe('Probiotic sprint')
    rerender(<RunningPlan data={deletePlan(one, 'p1', now)} today="2027-03-02" />)
    expect(container.innerHTML).toBe('')
    localStorage.clear()
  })
  it('drop-task: a task dragged from a list onto the box joins the plan shown', () => {
    // "Planner: drag tasks into a Focus plan"
    localStorage.clear()
    const onDropTask = vi.fn()
    const { container } = render(<RunningPlan data={withPlans(true)} today="2027-03-02" onDropTask={onDropTask} />)
    const box = container.querySelector('.running-plan') as HTMLElement
    const task = { types: ['text/plain', 'application/x-planner-task'], getData: (type: string) => (type === 'application/x-planner-task' ? 'q' : '') }
    fireEvent.dragOver(box, { dataTransfer: task })
    expect(box.className).toBe('running-plan drop-target')
    fireEvent.drop(box, { dataTransfer: task })
    expect(onDropTask).toHaveBeenCalledWith('q', 'p1')
    expect(box.className).toBe('running-plan')
    // Anything else dragged, such as a list, is not taken.
    const list = { types: ['text/plain', 'application/x-planner-list'], getData: () => 'shop' }
    fireEvent.dragOver(box, { dataTransfer: list })
    expect(box.className).toBe('running-plan')
    fireEvent.drop(box, { dataTransfer: list })
    expect(onDropTask).toHaveBeenCalledTimes(1)
  })
  it('drop-leave: the highlight goes when the drag leaves the box', () => {
    const { container } = render(<RunningPlan data={withPlans(true)} today="2027-03-02" onDropTask={vi.fn()} />)
    const box = container.querySelector('.running-plan') as HTMLElement
    fireEvent.dragOver(box, { dataTransfer: { types: ['application/x-planner-task'], getData: () => 'q' } })
    fireEvent.dragLeave(box)
    expect(box.className).toBe('running-plan')
  })
})
