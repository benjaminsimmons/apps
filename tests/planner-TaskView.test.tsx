// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TaskView, type TaskViewProps } from '../src/planner/TaskView.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const tasks = [
  sampleTask('a', 'shop', { title: 'Milk' }),
  sampleTask('b', 'tasks', { title: 'Old', done: true, completedAt: '2027-03-01T00:00:00.000Z' }),
  sampleTask('c', 'tasks', { title: 'Newer', done: true, completedAt: '2027-03-02T00:00:00.000Z' }),
]
const props = (extra: Partial<TaskViewProps> = {}): TaskViewProps => ({
  title: 'My Day', subtitle: 'Tasks you picked for today', tasks, lists: sampleData().lists, showList: true, today: '2027-03-02',
  selectedId: 'a', emptyText: 'Nothing here yet.', onAdd: () => true, onToggle: vi.fn(), onImportant: vi.fn(), onOpen: vi.fn(), ...extra,
})

describe('TaskView', () => {
  it('heading', () => {
    const { container } = render(<TaskView {...props({ tools: <button type="button">List options</button> })} />)
    expect(screen.getByRole('heading', { level: 1, name: 'My Day' }).id).toBe('view-title')
    expect(container.querySelector('section.task-view')?.getAttribute('aria-labelledby')).toBe('view-title')
    expect(container.querySelector('.subtitle')?.textContent).toBe('Tasks you picked for today')
    expect(screen.getByRole('button', { name: 'List options' })).toBeTruthy()
    const { container: c2 } = render(<TaskView {...props({ subtitle: '' })} />)
    expect(c2.querySelector('.subtitle')).toBeNull()
  })
  it('add', () => {
    const { rerender } = render(<TaskView {...props()} />)
    expect(screen.getByLabelText('Add a task')).toBeTruthy()
    rerender(<TaskView {...props({ onAdd: null })} />)
    expect(screen.queryByLabelText('Add a task')).toBeNull()
  })
  it('add passes the repeat', async () => {
    const onAdd = vi.fn(() => true)
    render(<TaskView {...props({ onAdd })} />)
    await userEvent.type(screen.getByLabelText('Add a task'), 'Bins')
    await userEvent.selectOptions(screen.getByLabelText('Repeat'), 'weekly')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(onAdd).toHaveBeenCalledWith('Bins', 'weekly')
  })
  it('open-tasks', () => {
    const { container, rerender } = render(<TaskView {...props()} />)
    const open = screen.getByRole('list', { name: 'Tasks to do' })
    expect(within(open).getAllByRole('listitem')).toHaveLength(1)
    expect(container.querySelector('.empty')).toBeNull()
    rerender(<TaskView {...props({ tasks: [] })} />)
    expect(container.querySelector('.empty')?.textContent).toBe('Nothing here yet.')
  })
  it('row-props', () => {
    const { container, rerender } = render(<TaskView {...props()} />)
    expect(container.querySelector('li.task.selected')?.textContent).toContain('Milk')
    expect(container.querySelector('.meta')?.textContent).toBe('Shopping')
    rerender(<TaskView {...props({ showList: false })} />)
    expect(container.querySelector('.meta')).toBeNull()
  })
  it('completed', () => {
    const { container } = render(<TaskView {...props()} />)
    expect(container.querySelector('details.completed summary')?.textContent).toBe('Completed (2)')
    const done = screen.getByRole('list', { name: 'Completed tasks' })
    expect(Array.from(done.querySelectorAll('.title')).map((b) => b.textContent)).toEqual(['Newer', 'Old'])
  })
  it('reorder', async () => {
    const onMove = vi.fn()
    const three = [sampleTask('a', 'tasks', { title: 'One' }), sampleTask('b', 'tasks', { title: 'Two' }), sampleTask('c', 'tasks', { title: 'Three' }), tasks[1]]
    const { container, rerender } = render(<TaskView {...props({ tasks: three, onMove })} />)
    expect(screen.queryAllByRole('button', { name: /^Move/ })).toHaveLength(0)
    const toggle = screen.getByRole('button', { name: 'Reorder' })
    expect(toggle.className).toBe('reorder-toggle')
    await userEvent.click(toggle)
    expect(screen.getByRole('button', { name: 'Done' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.queryByLabelText('Add a task')).toBeNull()
    expect(container.querySelector('details.completed')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Move up: One' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Move down: Three' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Move up: Two' }))
    expect(onMove.mock.calls).toEqual([['b', 'up']])
    expect(container.querySelector('li.moved .title')?.textContent).toBe('Two')
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.queryAllByRole('button', { name: /^Move/ })).toHaveLength(0)
    expect(container.querySelector('li.moved')).toBeNull()
    rerender(<TaskView {...props({ tasks: three })} />)
    expect(screen.queryByRole('button', { name: 'Reorder' })).toBeNull()
  })

  it('totals', () => {
    const { container, rerender } = render(<TaskView {...props()} />)
    expect(container.querySelector('.totals')).toBeNull()
    const sized = [
      sampleTask('a', 'shop', { title: 'Milk', estimate: 'H', tokenEstimate: 350000 }),
      sampleTask('d', 'shop', { title: 'Eggs', estimate: 'L' }),
      sampleTask('e', 'shop', { title: 'Done big', estimate: 'H', done: true, completedAt: '2027-03-01T00:00:00.000Z' }),
    ]
    rerender(<TaskView {...props({ tasks: sized })} />)
    expect(container.querySelector('p.totals')?.textContent).toBe('Open work: 1 H · 1 L · 350k tokens')
  })
  it('drag', async () => {
    const onOrder = vi.fn()
    const data = sampleData([sampleTask('a', 'tasks', { title: 'Alpha' }), sampleTask('b', 'tasks', { title: 'Beta' }), sampleTask('c', 'tasks', { title: 'Gamma' })])
    const { container } = render(<TaskView {...props({ tasks: data.tasks, onMove: vi.fn(), onOrder })} />)
    expect(container.querySelector('li[draggable]')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Reorder' }))
    const rows = Array.from(container.querySelectorAll('ul.tasks > li')) as HTMLElement[]
    expect(rows.every((r) => r.getAttribute('draggable') === 'true')).toBe(true)
    fireEvent.dragStart(rows[0])
    fireEvent.dragOver(rows[2])
    expect(rows[2].className).toContain('drop-target')
    fireEvent.drop(rows[2])
    expect(onOrder).toHaveBeenCalledWith(['b', 'c', 'a'])
  })
  it('drag-needs-order', async () => {
    const data = sampleData([sampleTask('a', 'tasks'), sampleTask('b', 'tasks')])
    const { container } = render(<TaskView {...props({ tasks: data.tasks, onMove: vi.fn() })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Reorder' }))
    expect(container.querySelector('li[draggable]')).toBeNull()
  })
  it('drag-without-arrows', async () => {
    const data = sampleData([sampleTask('a', 'tasks'), sampleTask('b', 'tasks')])
    const { container } = render(<TaskView {...props({ tasks: data.tasks, onOrder: vi.fn() })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Reorder' }))
    expect(container.querySelectorAll('li[draggable="true"]').length).toBe(2)
    expect(screen.queryAllByRole('button', { name: /^Move/ })).toHaveLength(0)
  })
})
