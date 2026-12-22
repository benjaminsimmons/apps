// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ListTools } from '../src/planner/ListTools.tsx'

const list = { id: 'shop', name: 'Shopping', areaId: null, updatedAt: '2027-03-01T00:00:00.000Z' }

describe('ListTools', () => {
  it('folded', () => {
    const { container } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} />)
    expect(container.querySelector('details.list-tools summary')?.textContent).toBe('List options')
  })
  it('rows', async () => {
    const { container } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} />)
    const form = container.querySelector('details.list-tools > form.list-rename')
    expect(form?.querySelector(':scope > div.field.grow > label[for="list-name"] + input#list-name')).not.toBeNull()
    expect(form?.querySelector(':scope > button[type="submit"]')?.textContent).toBe('Rename')
    const del = container.querySelector('details.list-tools > div.list-delete')
    expect(del?.querySelector('button.danger')?.textContent).toBe('Delete list')
    await userEvent.click(screen.getByRole('button', { name: 'Delete list' }))
    expect(del?.querySelector('p')?.textContent).toBe('This deletes the list and all its tasks.')
    expect(screen.getByRole('button', { name: 'Yes, delete this list' }).className).toBe('danger')
    expect(screen.getByRole('button', { name: 'Keep it' }).className).toBe('secondary')
    expect(del?.querySelectorAll('button').length).toBe(2)
  })
  it('rename', async () => {
    const onRename = vi.fn(() => true)
    render(<ListTools list={list} onRename={onRename} onDelete={() => undefined} />)
    const input = screen.getByLabelText('List name') as HTMLInputElement
    expect(input.value).toBe('Shopping')
    await userEvent.clear(input)
    await userEvent.type(input, 'Groceries')
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))
    expect(onRename).toHaveBeenCalledWith('Groceries')
    expect(input.value).toBe('Groceries')
    expect(screen.getByRole('status').textContent).toBe('List renamed.')
  })
  it('delete-confirm', async () => {
    const onDelete = vi.fn()
    render(<ListTools list={list} onRename={() => true} onDelete={onDelete} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete list' }))
    expect(onDelete).not.toHaveBeenCalled()
    expect(screen.getByText('This deletes the list and all its tasks.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(screen.queryByText('This deletes the list and all its tasks.')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Delete list' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this list' }))
    expect(onDelete).toHaveBeenCalled()
  })
  it('layout', async () => {
    const onLayout = vi.fn()
    const layouts = [{ id: 'dated', name: 'Dated work', fields: [] }, { id: 'check', name: 'Checklist', fields: [] }]
    const { container, rerender } = render(<ListTools list={{ ...list, layoutId: 'check' }} onRename={() => true} onDelete={() => undefined} layouts={layouts} onLayout={onLayout} />)
    const select = screen.getByLabelText('Task layout') as HTMLSelectElement
    expect(select.id).toBe('list-layout')
    expect(select.value).toBe('check')
    expect(Array.from(select.options).map((o) => [o.value, o.textContent])).toEqual([['', 'All fields'], ['dated', 'Dated work'], ['check', 'Checklist']])
    expect(container.querySelector('details.list-tools > form.list-rename ~ div.field > select#list-layout')).not.toBeNull()
    expect(container.querySelector('details.list-tools > div.field ~ div.list-delete')).not.toBeNull()
    await userEvent.selectOptions(select, '')
    expect(onLayout).toHaveBeenLastCalledWith(null)
    await userEvent.selectOptions(select, 'dated')
    expect(onLayout).toHaveBeenLastCalledWith('dated')
    rerender(<ListTools list={{ ...list, layoutId: 'gone' }} onRename={() => true} onDelete={() => undefined} layouts={layouts} onLayout={onLayout} />)
    expect((screen.getByLabelText('Task layout') as HTMLSelectElement).value).toBe('')
    rerender(<ListTools list={list} onRename={() => true} onDelete={() => undefined} layouts={[]} onLayout={onLayout} />)
    expect(screen.queryByLabelText('Task layout')).toBeNull()
    expect(container.querySelector('p.hint')?.textContent).toBe("Make task layouts in Settings to choose which fields this list's tasks show.")
    rerender(<ListTools list={list} onRename={() => true} onDelete={() => undefined} />)
    expect(container.querySelector('p.hint')).toBeNull()
  })
  it('move-to-area', async () => {
    const { unmount } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} areas={[]} />)
    expect(screen.queryByLabelText('Move to area')).toBeNull()
    unmount()
    const onArea = vi.fn()
    const areas = [{ id: 'w', name: 'Work', updatedAt: '2027-03-01T00:00:00.000Z' }, { id: 'h', name: 'Home', updatedAt: '2027-03-01T00:00:00.000Z' }]
    const { container } = render(<ListTools list={{ ...list, areaId: 'h' }} onRename={() => true} onDelete={() => undefined} areas={areas} onArea={onArea} />)
    const select = screen.getByLabelText('Move to area') as HTMLSelectElement
    expect(select.id).toBe('list-area')
    expect(select.value).toBe('h')
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['No area', 'Work', 'Home'])
    expect(container.querySelector('details.list-tools > div.field + div.list-delete')).not.toBeNull()
    await userEvent.selectOptions(select, 'w')
    expect(onArea).toHaveBeenCalledWith('w')
    expect(screen.getByRole('status').textContent).toBe('Moved to Work.')
    await userEvent.selectOptions(select, '')
    expect(onArea).toHaveBeenLastCalledWith(null)
    expect(screen.getByRole('status').textContent).toBe('Moved out of any area.')
  })
  it('moved-message-stays', async () => {
    const areas = [{ id: 'w', name: 'Work', updatedAt: '2027-03-01T00:00:00.000Z' }]
    const { rerender } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} areas={areas} onArea={() => undefined} />)
    await userEvent.selectOptions(screen.getByLabelText('Move to area'), 'w')
    rerender(<ListTools list={{ ...list, areaId: 'w' }} onRename={() => true} onDelete={() => undefined} areas={areas} onArea={() => undefined} />)
    expect(screen.getByRole('status').textContent).toBe('Moved to Work.')
  })
  it('sort', async () => {
    const onSort = vi.fn()
    const { rerender } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} />)
    expect(screen.queryByLabelText('Sort by')).toBeNull()
    rerender(<ListTools list={{ ...list, sort: 'title' }} onRename={() => true} onDelete={() => undefined} onSort={onSort} />)
    const select = screen.getByLabelText('Sort by') as HTMLSelectElement
    expect(select.value).toBe('title')
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['My order', 'Due date', 'Importance', 'Title', 'Date added'])
    await userEvent.selectOptions(select, 'due')
    await userEvent.selectOptions(select, '')
    expect(onSort.mock.calls).toEqual([['due', false], [null, false]])
  })
  it('sort-more: the choices given are offered, and Reverse order shows only while sorted and keeps the sort', async () => {
    const onSort = vi.fn()
    const sorts: [string, string][] = [['due', 'Due date'], ['priority', 'Priority'], ['custom:n', 'Cost']]
    const { rerender } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} onSort={onSort} sorts={sorts as never} />)
    const select = screen.getByLabelText('Sort by') as HTMLSelectElement
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['My order', 'Due date', 'Priority', 'Cost'])
    expect(screen.queryByLabelText('Reverse order')).toBeNull()
    rerender(<ListTools list={{ ...list, sort: 'custom:n', sortReverse: true }} onRename={() => true} onDelete={() => undefined} onSort={onSort} sorts={sorts as never} />)
    expect(select.value).toBe('custom:n')
    const reverse = screen.getByLabelText('Reverse order') as HTMLInputElement
    expect(reverse.checked).toBe(true)
    await userEvent.click(reverse)
    await userEvent.selectOptions(select, 'priority')
    expect(onSort.mock.calls).toEqual([['custom:n', false], ['priority', true]])
  })
  it('duplicate: Duplicate list shows only with onDuplicate, and calls it', async () => {
    const onDuplicate = vi.fn()
    const { rerender } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} />)
    expect(screen.queryByRole('button', { name: 'Duplicate list' })).toBeNull()
    rerender(<ListTools list={list} onRename={() => true} onDelete={() => undefined} onDuplicate={onDuplicate} />)
    await userEvent.click(screen.getByRole('button', { name: 'Duplicate list' }))
    expect(onDuplicate).toHaveBeenCalledTimes(1)
  })
  it('print: Print list shows only with onPrint, and calls it', async () => {
    const onPrint = vi.fn()
    const { rerender } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} />)
    expect(screen.queryByRole('button', { name: 'Print list' })).toBeNull()
    rerender(<ListTools list={list} onRename={() => true} onDelete={() => undefined} onPrint={onPrint} />)
    await userEvent.click(screen.getByRole('button', { name: 'Print list' }))
    expect(onPrint).toHaveBeenCalledTimes(1)
  })
  it('colour: Colour shows only with onColour, starts at the list colour, and passes the choice or null', async () => {
    const onColour = vi.fn()
    const { rerender } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} />)
    expect(screen.queryByLabelText('Colour')).toBeNull()
    rerender(<ListTools list={{ ...list, colour: 'red' }} onRename={() => true} onDelete={() => undefined} onColour={onColour} />)
    const select = screen.getByLabelText('Colour') as HTMLSelectElement
    expect(select.value).toBe('red')
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['No colour', 'Blue', 'Green', 'Amber', 'Red', 'Purple', 'Teal', 'Pink'])
    await userEvent.selectOptions(select, 'Teal')
    await userEvent.selectOptions(select, 'No colour')
    expect(onColour.mock.calls).toEqual([['teal'], [null]])
  })
  it('select', async () => {
    const onSelect = vi.fn()
    const { rerender } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} />)
    expect(screen.queryByRole('button', { name: 'Select tasks' })).toBeNull()
    rerender(<ListTools list={list} onRename={() => true} onDelete={() => undefined} onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: 'Select tasks' }))
    expect(onSelect).toHaveBeenCalledTimes(1)
  })
  it('cancel-changes', async () => {
    const onRename = vi.fn((name: string) => name !== '')
    render(<ListTools list={list} onRename={onRename} onDelete={() => undefined} />)
    const input = screen.getByLabelText('List name') as HTMLInputElement
    expect(screen.queryByRole('button', { name: 'Cancel changes' })).toBeNull()
    await userEvent.clear(input)
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel changes' }))
    expect(input.value).toBe('Shopping')
    await userEvent.type(input, ' two')
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))
    expect(screen.queryByRole('button', { name: 'Cancel changes' })).toBeNull()
    await userEvent.type(input, 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel changes' }))
    expect(input.value).toBe('Shopping two')
  })
})
