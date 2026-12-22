// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { WorkOrderPanel } from '../src/planner/WorkOrderPanel.tsx'
import { sampleTask } from './planner-fixtures.ts'
import { reviewedTask, work } from './planner-work-fixtures.ts'

describe('planner WorkOrderPanel', () => {
  afterEach(cleanup)
  it('none: nothing shows for a task with no work order', () => {
    const { container } = render(<WorkOrderPanel task={sampleTask('a', 'tasks')} />)
    expect(container.innerHTML).toBe('')
  })
  it('shows: the stage, each role and its agent, the steps, the checks and the cost', () => {
    render(<WorkOrderPanel task={reviewedTask()} />)
    const panel = screen.getByRole('region', { name: 'Work order' })
    expect(within(panel).getByText('Waiting for Ben')).toBeTruthy()
    expect(within(panel).getByText('Typing the code').nextSibling?.textContent).toBe('Qwen')
    expect(within(panel).getByText('Testing').nextSibling?.textContent).toBe('Claude')
    expect(within(panel).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Typing the code: Qwen, passed, 2 attempts, 14 minutes', 'Testing: Claude, passed, 1 attempt, 3 minutes', 'vitest: passed'])
    expect(within(panel).getByText('Claude 1,200 tokens, Gemini 300 tokens, Qwen 14 minutes')).toBeTruthy()
  })
  it('empty: a new work order says the defaults apply and nothing has run', () => {
    render(<WorkOrderPanel task={sampleTask('a', 'tasks', { work: work() })} />)
    expect(screen.getByText('The Agents page defaults.')).toBeTruthy()
    expect(screen.getByText('No steps yet.')).toBeTruthy()
    expect(screen.getByText('No checks yet.')).toBeTruthy()
  })
})
