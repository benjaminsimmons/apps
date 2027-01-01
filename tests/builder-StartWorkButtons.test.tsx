// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StartWorkButton } from '../src/builder/StartWorkButtons.tsx'
import { sampleTask } from './planner-fixtures.ts'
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
})
