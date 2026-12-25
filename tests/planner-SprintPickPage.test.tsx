// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SprintPickPage } from '../src/planner/SprintPickPage.tsx'
import { chooseSearch, decide } from '../src/planner/sprintPick.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'

afterEach(cleanup)

// "Sprint planning mode for iphone".
const plan = { id: 'p', name: 'Apps 2026-12-24', goal: '', start: '2026-12-24', end: '2026-12-31', finished: false, updatedAt: T0.toISOString() }
function data(): PlannerData {
  return { ...sampleData([sampleTask('a', 'tasks', { title: 'Build the page', estimate: 'M' }), sampleTask('b', 'tasks', { title: 'Do my tax return' })]),
    plans: [plan], searches: [{ id: 's', name: 'Everything open', done: 'open', groups: [], updatedAt: T0.toISOString() }] }
}
const props = (d: PlannerData) => ({ data: d, planId: 'p', onPick: vi.fn(), onSearch: vi.fn(), onOpen: vi.fn(), go: vi.fn() })

describe('planner SprintPickPage', () => {
  it('search: picking a saved search reports it for the plan', async () => {
    const p = props(data())
    render(<SprintPickPage {...p} />)
    await userEvent.selectOptions(screen.getByLabelText('Choose from'), 's')
    expect(p.onSearch).toHaveBeenCalledWith('p', 's')
  })
  it('undecided: Not decided lists the search\'s tasks with In plan and Not in plan, each saved with one tap', async () => {
    const p = props(chooseSearch(data(), 'p', 's', T1))
    render(<SprintPickPage {...p} />)
    expect(screen.getByRole('button', { name: 'Not decided 2' }).getAttribute('aria-pressed')).toBe('true')
    await userEvent.click(screen.getByRole('button', { name: 'In plan: Build the page' }))
    expect(p.onPick).toHaveBeenCalledWith('p', 'a', 'in')
    await userEvent.click(screen.getByRole('button', { name: 'Not in plan: Do my tax return' }))
    expect(p.onPick).toHaveBeenCalledWith('p', 'b', 'out')
  })
  it('back: under In plan a task can go to Not in plan or back to Not decided, and the size line counts it', async () => {
    const p = props(decide(chooseSearch(data(), 'p', 's', T0), 'p', 'a', 'in', T1))
    render(<SprintPickPage {...p} />)
    expect(screen.getByText('In plan: 1 task · M 1')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'In plan 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'Back to not decided: Build the page' }))
    expect(p.onPick).toHaveBeenCalledWith('p', 'a', 'undecided')
    expect(screen.getByRole('button', { name: 'Not in plan: Build the page' })).toBeTruthy()
  })
  it('open: tapping a title opens Task details', async () => {
    const p = props(chooseSearch(data(), 'p', 's', T1))
    render(<SprintPickPage {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Build the page' }))
    expect(p.onOpen).toHaveBeenCalledWith('a')
  })
})
