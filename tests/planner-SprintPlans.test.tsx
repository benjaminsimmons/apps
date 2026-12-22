// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SprintPlans } from '../src/planner/SprintPlans.tsx'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const at = '2027-03-01T00:00:00.000Z'
const data = (): PlannerData => {
  const d = sampleData([sampleTask('a', 'tasks', { focusId: 'p1', title: 'Wash the windows' }), sampleTask('b', 'tasks', { title: 'Loose' })])
  d.settings = { ...d.settings, extras: true }
  d.plans = [
    { id: 'p1', name: 'Spring clean', goal: '', start: '2027-03-01', end: '2027-03-31', finished: false, updatedAt: at },
    { id: 'p2', name: 'Garden', goal: '', start: '2027-03-05', end: '2027-03-31', finished: false, updatedAt: at },
  ]
  return d
}
const TASK = 'application/x-planner-task'
const dragged = (id: string) => ({ types: ['text/plain', TASK], getData: (t: string) => (t === TASK ? id : '') })
const props = () => ({ data: data(), onDropPlan: vi.fn(), onLeavePlan: vi.fn() })

describe('SprintPlans', () => {
  it('plans-with-tasks: each open plan is a section, open to start, that can be closed, with its tasks as links', async () => {
    // "Have a sprint planning mode"
    render(<SprintPlans {...props()} />)
    const plan = screen.getByRole('group', { name: /Spring clean/ })
    expect(plan.hasAttribute('open')).toBe(true)
    const link = within(plan).getByRole('link', { name: 'Wash the windows' })
    expect(link.getAttribute('href')).toBe('#/planner/list/tasks?task=a')
    expect(within(screen.getByRole('group', { name: /Garden/ })).getByText('Drag a task here to add it.')).toBeTruthy()
    await userEvent.click(within(plan).getByText('Spring clean'))
    expect(plan.hasAttribute('open')).toBe(false)
  })
  it('drop-joins: a task dropped on a plan joins it, with the plan highlighted while it is over', () => {
    const p = props()
    render(<SprintPlans {...p} />)
    const garden = screen.getByRole('group', { name: /Garden/ })
    fireEvent.dragOver(garden, { dataTransfer: dragged('b') })
    expect(garden.className).toBe('sprint-plan drop-target')
    fireEvent.drop(garden, { dataTransfer: dragged('b') })
    expect(p.onDropPlan).toHaveBeenCalledWith('b', 'p2')
    expect(garden.className).toBe('sprint-plan')
  })
  it('drag-off: a plan\'s task can be dragged onto "take off its plan", or taken off with its button', async () => {
    const p = props()
    render(<SprintPlans {...p} />)
    const row = within(screen.getByRole('group', { name: /Spring clean/ })).getByRole('listitem')
    const setData = vi.fn()
    fireEvent.dragStart(row, { dataTransfer: { setData, effectAllowed: '' } })
    expect(setData).toHaveBeenCalledWith(TASK, 'a')
    const off = screen.getByText('Drop a task here to take it off its plan.')
    expect(off.className).toBe('sprint-off')
    fireEvent.dragOver(off, { dataTransfer: dragged('a') })
    expect(off.className).toBe('sprint-off drop-target')
    fireEvent.drop(off, { dataTransfer: dragged('a') })
    expect(p.onLeavePlan).toHaveBeenCalledWith('a')
    await userEvent.click(screen.getByRole('button', { name: 'Take "Wash the windows" off Spring clean' }))
    expect(p.onLeavePlan).toHaveBeenCalledTimes(2)
  })
  it('no-plans: with no open plan it says where to start one', () => {
    const d = data(); d.plans = []
    render(<SprintPlans data={d} onDropPlan={vi.fn()} onLeavePlan={vi.fn()} />)
    expect(screen.getByText(/No open Focus plans/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Focus plans' }).getAttribute('href')).toBe('#/planner/focus')
  })
})
