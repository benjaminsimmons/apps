// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SearchGrid } from '../src/planner/SearchGrid.tsx'
import { sampleData, sampleTask, T0 } from './planner-fixtures.ts'

const start = () => {
  const d = sampleData([sampleTask('a', 'tasks', { title: 'Paint', due: '2027-03-09', custom: { ok: true } })])
  d.fields = [{ id: 'ok', name: 'Approved', type: 'check', updatedAt: T0.toISOString() }, { id: 'n', name: 'Tins', type: 'number', updatedAt: T0.toISOString() }]
  d.settings = { ...d.settings, layouts: [{ id: 'l', name: 'Buy', fields: ['due', 'repeat', 'custom:ok', 'custom:n', 'steps'] }] }
  return d
}

describe('SearchGrid', () => {
  it('read-only: without onSave the cells are text and a title opens its task', async () => {
    const onOpen = vi.fn()
    const { container } = render(<SearchGrid data={start()} tasks={start().tasks} layoutId="l" onOpen={onOpen} />)
    expect(container.querySelector('tbody input, tbody select')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Paint' }))
    expect(onOpen).toHaveBeenCalledWith('a')
  })
  it('edit: with onSave each cell saves its field, text when the box is left or Enter is pressed, the rest when changed', async () => {
    const onSave = vi.fn(() => true)
    const onOpen = vi.fn()
    render(<SearchGrid data={start()} tasks={start().tasks} layoutId="l" onOpen={onOpen} onSave={onSave} />)
    const title = screen.getByLabelText('Title: Paint')
    await userEvent.clear(title)
    await userEvent.type(title, 'Paint the shed')
    expect(onSave).not.toHaveBeenCalled()
    await userEvent.tab()
    await userEvent.type(screen.getByLabelText('Tins: Paint'), '4{Enter}')
    await userEvent.selectOptions(screen.getByLabelText('Repeat: Paint'), 'Every week')
    await userEvent.click(screen.getByLabelText('Approved: Paint'))
    await userEvent.clear(screen.getByLabelText('Due date: Paint'))
    expect(onSave.mock.calls).toEqual([
      ['a', { title: 'Paint the shed' }], ['a', { custom: { n: '4' } }], ['a', { repeat: 'weekly' }], ['a', { custom: { ok: null } }], ['a', { due: null }],
    ])
    await userEvent.click(screen.getByRole('button', { name: 'Open: Paint' }))
    expect(onOpen).toHaveBeenCalledWith('a')
  })
  it('drag-rows: each row, in search results or a list\'s grid, can be dragged onto a plan or list in the menu, but not from inside a box', () => {
    // "Have a sprint planning mode"
    const d = sampleData([sampleTask('a', 'tasks', { title: 'Wash the windows' })])
    const { rerender } = render(<SearchGrid data={d} tasks={d.tasks} layoutId={null} onOpen={vi.fn()} />)
    const row = screen.getByRole('button', { name: 'Wash the windows' }).closest('tr') as HTMLElement
    expect(row.getAttribute('draggable')).toBe('true')
    const setData = vi.fn()
    fireEvent.dragStart(row, { dataTransfer: { setData, effectAllowed: '' } })
    expect(setData).toHaveBeenCalledWith('application/x-planner-task', 'a')
    rerender(<SearchGrid data={d} tasks={d.tasks} layoutId={null} onOpen={vi.fn()} onSave={vi.fn(() => true)} />)
    const box = screen.getByLabelText('Title: Wash the windows')
    const inBox = vi.fn()
    expect(fireEvent.dragStart(box, { dataTransfer: { setData: inBox, effectAllowed: '' } })).toBe(false)
    expect(inBox).not.toHaveBeenCalled()
  })
})
