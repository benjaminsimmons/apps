// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FocusView, type FocusViewProps } from '../src/planner/FocusView.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const at = '2027-03-01T00:00:00.000Z'
const data = () => {
  const d = sampleData([
    sampleTask('a', 'tasks', { title: 'Clear garage', focusId: 'p1', estimate: 'M', tokenEstimate: 20000 }),
    sampleTask('b', 'tasks', { title: 'Sort shed', focusId: 'p1', done: true }),
    sampleTask('c', 'tasks', { title: 'Old job', focusId: 'p0', done: true }),
  ])
  d.settings = { extras: true }
  d.plans = [
    { id: 'p0', name: 'January', goal: '', start: '2027-01-01', end: '2027-01-14', finished: true, updatedAt: at },
    { id: 'p1', name: 'Spring clean', goal: 'Clear the garage', start: '2027-03-01', end: '2027-03-03', finished: false, updatedAt: at },
  ]
  return d
}
const props = (extra: Partial<FocusViewProps> = {}): FocusViewProps => ({
  data: data(), today: '2027-03-02', onAddPlan: vi.fn(() => true), onFinish: vi.fn(), onToggle: vi.fn(), onImportant: vi.fn(), onOpen: vi.fn(), ...extra,
})

describe('FocusView', () => {
  it('elsewhere: a plan with tasks that only App Builder shows says so before it is finished', () => {
    const { rerender } = render(<FocusView {...props({ openElsewhere: () => 2 })} />)
    expect(screen.getAllByText('2 more tasks to do in this plan are in App Builder. Finishing the plan takes them off it too.').length).toBeGreaterThan(0)
    rerender(<FocusView {...props({ openElsewhere: () => 0 })} />)
    expect(screen.queryByText(/in App Builder\. Finishing/)).toBeNull()
  })
  it('heading', () => {
    render(<FocusView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Focus plans' }).id).toBe('view-title')
    expect(screen.getByText(/^A Focus plan is a short burst of work/)).toBeTruthy()
  })
  it('open', async () => {
    const p = props()
    const { container, rerender } = render(<FocusView {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Spring clean' }).id).toBe('plan-p1')
    expect(screen.getByText('Clear the garage')).toBeTruthy()
    expect(screen.getByText('Ends Tomorrow')).toBeTruthy()
    expect(screen.getByText('1 of 2 done')).toBeTruthy()
    expect(container.querySelector('article.plan p.totals')?.textContent).toBe('Work left: 1 M · 20k tokens')
    expect(container.querySelectorAll('article.plan li.task')).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Finish Spring clean' }))
    expect(p.onFinish).toHaveBeenCalledWith('p1')
    const six = data()
    six.tasks.push(sampleTask('x', 'shop', { title: 'Buy boxes', focusId: 'p2' }))
    for (let i = 2; i <= 6; i++) {
      six.plans.push({ id: 'p' + i, name: 'Sprint ' + i, goal: '', start: '2027-03-01', end: '2027-03-03', finished: false, updatedAt: at, listId: i === 2 ? 'shop' : null })
    }
    rerender(<FocusView {...props({ data: six })} />)
    expect(container.querySelectorAll('article.plan')).toHaveLength(6)
    expect(Array.from(container.querySelectorAll('article.plan h2')).map((h) => h.textContent)).toEqual(['Spring clean', 'Sprint 2', 'Sprint 3', 'Sprint 4', 'Sprint 5', 'Sprint 6'])
    expect(screen.getByText('List: Shopping')).toBeTruthy()
    expect(screen.getAllByText('0 of 0 done')).toHaveLength(4)
    expect(screen.getByText('0 of 1 done')).toBeTruthy()
    rerender(<FocusView {...props({ data: sampleData() })} />)
    expect(container.querySelector('.empty')?.textContent).toBe('No Focus plan yet. Start one below.')
  })
  it('archived-hidden', () => {
    const d = data()
    d.areas = [{ id: 'gone', name: 'Archive', archived: true, updatedAt: at }]
    d.lists = d.lists.map((l) => l.id === 'tasks' ? { ...l, areaId: 'gone' } : l)
    render(<FocusView {...props({ data: d })} />)
    expect(screen.queryByText('Clear garage')).toBeNull()
  })
  it('picked-first', () => {
    localStorage.clear()
    const d = data()
    d.plans.push({ id: 'p2', name: 'Summer', goal: '', start: '2027-03-02', end: '2027-03-09', finished: false, updatedAt: at })
    localStorage.setItem('planner-running-plan', 'p2')
    const { container } = render(<FocusView {...props({ data: d })} />)
    const names = () => Array.from(container.querySelectorAll('article.plan h2')).map((h) => h.textContent)
    expect(names()).toEqual(['Summer', 'Spring clean'])
    act(() => {
      localStorage.setItem('planner-running-plan', 'p1')
      window.dispatchEvent(new Event('planner-running-plan'))
    })
    expect(names()).toEqual(['Spring clean', 'Summer'])
    localStorage.clear()
  })
  it('new-plan', async () => {
    const p = props()
    render(<FocusView {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Start a Focus plan' })).toBeTruthy()
    expect((screen.getByLabelText('Start') as HTMLInputElement).value).toBe('2027-03-02')
    expect((screen.getByLabelText('End') as HTMLInputElement).value).toBe('2027-03-15')
    expect(screen.getByLabelText('End').hasAttribute('readonly')).toBe(false)
    await userEvent.clear(screen.getByLabelText('End'))
    await userEvent.type(screen.getByLabelText('End'), '2027-03-20')
    await userEvent.type(screen.getByLabelText('Name'), 'Tax time')
    await userEvent.type(screen.getByLabelText('Goal'), 'Lodge the return')
    await userEvent.click(screen.getByRole('button', { name: 'Start plan' }))
    expect(p.onAddPlan).toHaveBeenCalledWith('Tax time', 'Lodge the return', '2027-03-02', '2027-03-20')
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('')
  })
  it('earlier', () => {
    render(<FocusView {...props()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Finished plans' })).toBeTruthy()
    expect(screen.getByText((_, el) => el?.tagName === 'LI' && el.textContent === 'January: 1 of 1 done')).toBeTruthy()
  })
  it('plan-dates', async () => {
    const { unmount } = render(<FocusView {...props()} />)
    expect(screen.queryByText('Change dates')).toBeNull()
    unmount()
    const onPlanDates = vi.fn(() => true)
    const { container } = render(<FocusView {...props({ onPlanDates })} />)
    const box = container.querySelector('article.plan details.plan-dates') as HTMLDetailsElement
    expect(box.querySelector('summary')?.textContent).toBe('Change dates')
    const start = screen.getByLabelText('New start') as HTMLInputElement
    const end = screen.getByLabelText('New end') as HTMLInputElement
    expect([start.type, start.id, start.value, end.value]).toEqual(['date', 'plan-start-p1', '2027-03-01', '2027-03-03'])
    await userEvent.clear(end)
    await userEvent.type(end, '2027-03-21')
    await userEvent.click(screen.getByRole('button', { name: 'Save dates: Spring clean' }))
    expect(onPlanDates).toHaveBeenCalledWith('p1', '2027-03-01', '2027-03-21')
    expect(screen.getByRole('status').textContent).toBe('Dates saved.')
  })
  it('cancel-dates', async () => {
    render(<FocusView {...props({ onPlanDates: vi.fn(() => false) })} />)
    const end = screen.getByLabelText('New end') as HTMLInputElement
    expect(screen.queryByRole('button', { name: 'Cancel changes: Spring clean' })).toBeNull()
    await userEvent.clear(end)
    await userEvent.type(end, '2027-03-21')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel changes: Spring clean' }))
    expect(end.value).toBe('2027-03-03')
    expect(screen.queryByRole('button', { name: 'Cancel changes: Spring clean' })).toBeNull()
  })
  it('plan-details', async () => {
    const { unmount } = render(<FocusView {...props()} />)
    expect(screen.queryByText('Rename or change goal')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Reopen January' })).toBeNull()
    unmount()
    const onPlanDetails = vi.fn(() => true)
    const onReopen = vi.fn()
    const { container } = render(<FocusView {...props({ onPlanDetails, onReopen })} />)
    const box = container.querySelector('article.plan details.plan-details') as HTMLDetailsElement
    expect(box.querySelector('summary')?.textContent).toBe('Rename or change goal')
    const name = screen.getByLabelText('Plan name') as HTMLInputElement
    const goal = screen.getByLabelText('Plan goal') as HTMLTextAreaElement
    expect([name.id, name.value, goal.value]).toEqual(['plan-name-p1', 'Spring clean', 'Clear the garage'])
    await userEvent.clear(name)
    await userEvent.type(name, 'Big clean')
    await userEvent.clear(goal)
    await userEvent.type(goal, 'Clear the shed')
    await userEvent.click(screen.getByRole('button', { name: 'Save name and goal: Spring clean' }))
    expect(onPlanDetails).toHaveBeenCalledWith('p1', 'Big clean', 'Clear the shed')
    expect(screen.getByRole('status').textContent).toBe('Name and goal saved.')
    await userEvent.click(screen.getByRole('button', { name: 'Reopen January' }))
    expect(onReopen).toHaveBeenCalledWith('p0')
  })
  it('clear-dates', async () => {
    render(<FocusView {...props({ onPlanDates: vi.fn(() => true) })} />)
    for (const [button, label] of [['Clear start', 'Start'], ['Clear end', 'End'], ['Clear new start: Spring clean', 'New start'], ['Clear new end: Spring clean', 'New end']]) {
      await userEvent.click(screen.getByRole('button', { name: button }))
      expect((screen.getByLabelText(label) as HTMLInputElement).value, label).toBe('')
    }
    expect(screen.getByRole('button', { name: 'Cancel changes: Spring clean' })).toBeTruthy()
  })
  it('plan-tools: what App Builder adds shows on each open plan, and nothing without it', () => {
    const { rerender } = render(<FocusView {...props()} />)
    expect(screen.queryByText(/^Tools for/)).toBeNull()
    rerender(<FocusView {...props({ planTools: (plan) => <p>Tools for {plan.name}</p> })} />)
    expect(screen.getByText('Tools for Spring clean')).toBeTruthy()
  })
})
