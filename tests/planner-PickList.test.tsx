// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PickList, type PickListProps } from '../src/planner/PickList.tsx'
import { sampleTask } from './planner-fixtures.ts'

afterEach(cleanup)

// "Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks".
const filters: PickListProps['filters'] = [{ filter: 'undecided', label: 'Not decided' }, { filter: 'in', label: 'Selected' }, { filter: 'out', label: 'Not selected' }]
const props = (extra: Partial<PickListProps> = {}): PickListProps => ({
  filters, counts: { undecided: 2, in: 1, out: 0 }, filter: 'undecided', onFilter: vi.fn(),
  rows: [{ task: sampleTask('a', 'shop', { title: 'Milk', estimate: 'M' }), note: 'in "Pantry"' }, { task: sampleTask('b', 'shop', { title: 'Bread' }), note: null }],
  moves: { undecided: 'Back to not decided', in: 'Select', out: 'Leave out' }, onMove: vi.fn(), ...extra,
})
const firstRow = () => document.querySelector('ul.sprint-pick-list > li') as HTMLElement

describe('planner PickList', () => {
  it('filters: one button per filter, in the order given, with its count; the shown one is pressed, and pressing another reports it', async () => {
    const p = props()
    render(<PickList {...p} />)
    const group = screen.getByRole('group', { name: 'Filter' })
    expect(group.className).toBe('sprint-pick-filters')
    const buttons = within(group).getAllByRole('button')
    expect(buttons.map((b) => b.textContent)).toEqual(['Not decided 2', 'Selected 1', 'Not selected 0'])
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false'])
    await userEvent.click(screen.getByRole('button', { name: 'Selected 1' }))
    expect(p.onFilter).toHaveBeenCalledWith('in')
  })
  it('list: the shown filter names the list; each row has its title, its size and its note', () => {
    const { container } = render(<PickList {...props()} />)
    expect(container.querySelector('ul.sprint-pick-list')?.getAttribute('aria-label')).toBe('Not decided')
    const rows = Array.from(container.querySelectorAll('ul.sprint-pick-list > li'))
    expect(rows.map((li) => li.querySelector('.sprint-pick-row .sprint-pick-title')?.textContent)).toEqual(['Milk', 'Bread'])
    expect(rows[0].querySelector('.sprint-pick-row .sprint-pick-estimate')?.textContent).toBe('M')
    expect(rows[0].querySelector('.sprint-pick-estimate')?.getAttribute('aria-label')).toBe('Size M')
    expect(rows[0].querySelector('.sprint-pick-other')?.textContent).toBe('in "Pantry"')
    expect(rows[1].querySelector('.sprint-pick-estimate')).toBeNull()
    expect(rows[1].querySelector('.sprint-pick-other')).toBeNull()
  })
  it('moves: each row has a button for each other filter, in, then out, then not decided, named with the task', async () => {
    const p = props()
    const { unmount } = render(<PickList {...p} />)
    expect(within(firstRow()).getAllByRole('button').map((b) => b.textContent)).toEqual(['Select', 'Leave out'])
    expect(firstRow().querySelector('.sprint-pick-moves')?.children).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Leave out: Milk' }))
    expect(p.onMove).toHaveBeenCalledWith('a', 'out')
    unmount()
    render(<PickList {...props({ filter: 'in' })} />)
    expect(within(firstRow()).getAllByRole('button').map((b) => b.textContent)).toEqual(['Leave out', 'Back to not decided'])
    expect(screen.getByRole('button', { name: 'Back to not decided: Bread' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Select: Bread' })).toBeNull()
  })
  it('open: with onOpen the title is a button that opens the task; without it the title is plain text', async () => {
    const onOpen = vi.fn()
    const { container, unmount } = render(<PickList {...props({ onOpen })} />)
    expect(container.querySelector('.sprint-pick-title')?.tagName).toBe('BUTTON')
    expect(container.querySelector('.sprint-pick-title')?.getAttribute('title')).toBe('Milk')
    await userEvent.click(screen.getByRole('button', { name: 'Milk' }))
    expect(onOpen).toHaveBeenCalledWith('a')
    unmount()
    const plain = render(<PickList {...props()} />)
    expect(screen.queryByRole('button', { name: 'Milk' })).toBeNull()
    expect(plain.container.querySelector('.sprint-pick-title')?.tagName).toBe('SPAN')
  })
  it('empty: with no rows, Not decided says there is nothing left to decide and the others say there are no tasks, with no list', () => {
    const { container, unmount } = render(<PickList {...props({ rows: [] })} />)
    expect(screen.getByText('Nothing left to decide.').className).toBe('hint')
    expect(container.querySelector('ul')).toBeNull()
    unmount()
    render(<PickList {...props({ rows: [], filter: 'out' })} />)
    expect(screen.getByText('No tasks here.')).toBeTruthy()
  })
})
