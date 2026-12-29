// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlanStartWork, StartWorkButton } from '../src/builder/StartWorkButtons.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { reviewedTask } from './planner-work-fixtures.ts'

afterEach(cleanup)

// "Planner: start work on a task or a Focus plan from Planner".
describe('planner StartWorkButtons', () => {
  it('task: an open task with no work order has Start work, which starts it', async () => {
    const onStart = vi.fn(() => true)
    render(<StartWorkButton task={sampleTask('a', 'tasks', { title: 'Add the Agents page' })} onStart={onStart} />)
    expect(screen.getByRole('region', { name: 'Start work' }).textContent).toContain('Agents page')
    await userEvent.click(screen.getByRole('button', { name: 'Start work' }))
    expect(onStart).toHaveBeenCalledWith(['a'])
  })
  it('task-not-started: a failed start says so', async () => {
    render(<StartWorkButton task={sampleTask('a', 'tasks')} onStart={() => false} />)
    await userEvent.click(screen.getByRole('button', { name: 'Start work' }))
    expect(screen.getByRole('status').textContent).toBe('App Builder could not start work on this task.')
  })
  it('task-started: a task with a work order, or a done task, has no Start work', () => {
    render(<><StartWorkButton task={reviewedTask()} onStart={vi.fn()} /><StartWorkButton task={sampleTask('b', 'tasks', { done: true })} onStart={vi.fn()} /></>)
    expect(screen.queryByRole('button', { name: 'Start work' })).toBeNull()
  })
  it('plan: a Focus plan starts work on each of its open tasks with no work order, then says how many', async () => {
    const data = sampleData([sampleTask('a', 'tasks', { focusId: 'p' }), sampleTask('b', 'tasks', { focusId: 'p' }), reviewedTask({ focusId: 'p' })])
    const onStart = vi.fn(() => true)
    const { rerender } = render(<PlanStartWork data={data} planId="p" planName="Sprint" onStart={onStart} />)
    await userEvent.click(screen.getByRole('button', { name: 'Start work on 2 tasks: Sprint' }))
    expect(onStart).toHaveBeenCalledWith(['a', 'b'])
    expect(screen.getByRole('status').textContent).toBe('Work started on 2 tasks.')
    rerender(<PlanStartWork data={sampleData([reviewedTask({ focusId: 'p' })])} planId="p" planName="Sprint" onStart={onStart} />)
    expect(screen.queryByRole('button', { name: /^Start work/ })).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('Work started on 2 tasks.')
  })
  it('plan-none: a plan with nothing to start shows nothing', () => {
    const { container } = render(<PlanStartWork data={sampleData([sampleTask('a', 'tasks', { focusId: 'p', done: true })])} planId="p" planName="Sprint" onStart={vi.fn()} />)
    expect(container.textContent).toBe('')
  })
})
