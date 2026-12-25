// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AreasEditor, type AreasEditorProps } from '../src/planner/AreasEditor.tsx'
import { sampleData } from './planner-fixtures.ts'

const data = () => {
  const d = sampleData()
  d.areas = [
    { id: 'h', name: 'Home', updatedAt: '2027-01-01T00:00:00.000Z' },
    { id: 'old', name: 'Old', updatedAt: '2027-01-01T00:00:00.000Z', deleted: true },
  ]
  d.lists[1] = { ...d.lists[1], areaId: 'h' }
  return d
}
const props = (extra: Partial<AreasEditorProps> = {}): AreasEditorProps => ({
  data: data(), onAddArea: vi.fn(() => true), onDeleteArea: vi.fn(), onListArea: vi.fn(), onArchiveArea: vi.fn(), onRenameArea: vi.fn(() => true), onOrderAreas: vi.fn(), ...extra,
})

describe('AreasEditor', () => {
  it('section', () => {
    render(<AreasEditor {...props()} />)
    expect(screen.getByRole('heading', { level: 3, name: 'Areas' }).id).toBe('areas-title')
    expect(screen.getByText(/^Group your lists, for example Home and Work\. Tick Archived/)).toBeTruthy()
  })
  it('area-list', async () => {
    const p = props()
    const { container } = render(<AreasEditor {...p} />)
    expect(container.querySelectorAll('ul.areas li')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Delete area: Home' }))
    expect(p.onDeleteArea).toHaveBeenCalledWith('h')
  })
  it('archived', async () => {
    const p = props()
    const { rerender } = render(<AreasEditor {...p} />)
    const box = screen.getByRole('checkbox', { name: 'Archived: Home' }) as HTMLInputElement
    expect(box.checked).toBe(false)
    expect(box.closest('label')?.textContent?.trim()).toBe('Archived')
    await userEvent.click(box)
    expect(p.onArchiveArea).toHaveBeenCalledWith('h', true)
    const d = data()
    d.areas[0] = { ...d.areas[0], archived: true }
    rerender(<AreasEditor {...props({ data: d, onArchiveArea: p.onArchiveArea })} />)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Archived: Home' }))
    expect(p.onArchiveArea).toHaveBeenLastCalledWith('h', false)
  })
  it('new-area', async () => {
    const p = props()
    render(<AreasEditor {...p} />)
    const input = screen.getByLabelText('New area') as HTMLInputElement
    await userEvent.type(input, 'Work{Enter}')
    expect(p.onAddArea).toHaveBeenCalledWith('Work')
    expect(input.value).toBe('')
  })
  it('list-areas', async () => {
    const p = props()
    render(<AreasEditor {...p} />)
    expect(screen.getByRole('heading', { level: 3, name: 'Which area each list is in' })).toBeTruthy()
    const shop = screen.getByLabelText('Shopping') as HTMLSelectElement
    expect(shop.value).toBe('h')
    expect(Array.from(shop.options).map((o) => o.textContent)).toEqual(['No area', 'Home'])
    expect((screen.getByLabelText('Tasks') as HTMLSelectElement).value).toBe('')
    await userEvent.selectOptions(screen.getByLabelText('Tasks'), 'h')
    expect(p.onListArea).toHaveBeenCalledWith('tasks', 'h')
    await userEvent.selectOptions(shop, '')
    expect(p.onListArea).toHaveBeenCalledWith('shop', null)
  })
  it('rename-area', async () => {
    const p = props()
    render(<AreasEditor {...p} />)
    const box = screen.getByLabelText('Area name: Home') as HTMLInputElement
    expect(box.value).toBe('Home')
    await userEvent.clear(box)
    await userEvent.type(box, 'House')
    await userEvent.click(screen.getByRole('button', { name: 'Rename area: Home' }))
    expect(p.onRenameArea).toHaveBeenCalledWith('h', 'House')
    expect(screen.getByRole('status').textContent).toBe('Area renamed.')
  })
  it('area-order', () => {
    const d = data()
    d.areas = [{ id: 'h', name: 'Home', updatedAt: '2027-01-01T00:00:00.000Z', rank: 2 }, { id: 'w', name: 'Work', updatedAt: '2027-01-01T00:00:00.000Z', rank: 1 }]
    const { container } = render(<AreasEditor {...props({ data: d })} />)
    expect(Array.from(container.querySelectorAll('ul.areas li input[type="text"]')).map((i) => (i as HTMLInputElement).value)).toEqual(['Work', 'Home'])
    const select = container.querySelector('select') as HTMLSelectElement
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['No area', 'Work', 'Home'])
  })
  it('drag-areas', () => {
    const d = data()
    d.areas = [{ id: 'h', name: 'Home', updatedAt: '2027-01-01T00:00:00.000Z' }, { id: 'w', name: 'Work', updatedAt: '2027-01-01T00:00:00.000Z' }]
    const p = props({ data: d })
    const { container } = render(<AreasEditor {...p} />)
    const rows = Array.from(container.querySelectorAll('ul.areas > li')) as HTMLElement[]
    expect(rows.every((r) => r.getAttribute('draggable') === 'true')).toBe(true)
    fireEvent.dragStart(rows[1])
    fireEvent.dragOver(rows[0])
    expect(rows[0].className).toBe('drop-target')
    fireEvent.drop(rows[0])
    expect(p.onOrderAreas).toHaveBeenCalledWith(['w', 'h'])
  })
  it('move-area-buttons', async () => {
    const d = data()
    d.areas = [{ id: 'h', name: 'Home', updatedAt: '2027-01-01T00:00:00.000Z' }, { id: 'w', name: 'Work', updatedAt: '2027-01-01T00:00:00.000Z' }]
    const { unmount } = render(<AreasEditor {...props({ data: d })} />)
    expect(screen.queryByRole('button', { name: /^Move/ })).toBeNull()
    unmount()
    const p = props({ data: d, moveButtons: true })
    render(<AreasEditor {...p} />)
    expect(screen.queryByRole('button', { name: 'Move up: Home' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Move down: Work' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Move down: Home' }))
    expect(p.onOrderAreas).toHaveBeenCalledWith(['w', 'h'])
  })
  it('list-area-rows', () => {
    const { container } = render(<AreasEditor {...props()} />)
    const label = container.querySelector('label[for="area-shop"]') as HTMLLabelElement
    expect(label.textContent).toBe('Shopping')
    expect(label.querySelector('select')).toBeNull()
    expect(screen.getByLabelText('Shopping', { exact: true }).tagName).toBe('SELECT')
  })
  it('cancel-changes', async () => {
    render(<AreasEditor {...props({ onRenameArea: vi.fn(() => false) })} />)
    const box = screen.getByLabelText('Area name: Home') as HTMLInputElement
    expect(screen.queryByRole('button', { name: 'Cancel changes: Home' })).toBeNull()
    await userEvent.clear(box)
    await userEvent.click(screen.getByRole('button', { name: 'Rename area: Home' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel changes: Home' }))
    expect(box.value).toBe('Home')
    expect(screen.queryByRole('button', { name: 'Cancel changes: Home' })).toBeNull()
  })
  it('button-colours', () => {
    const d = data()
    d.areas.push({ id: 'w', name: 'Work', updatedAt: '2027-01-01T00:00:00.000Z' })
    render(<AreasEditor {...props({ data: d, moveButtons: true })} />)
    const cls = (name: string) => screen.getByRole('button', { name }).className
    expect([cls('Rename area: Home'), cls('Delete area: Home'), cls('Move down: Home'), cls('Move up: Work')]).toEqual(['secondary', 'danger', 'secondary', 'secondary'])
  })
})
