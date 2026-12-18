// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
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
  data: data(), onAddArea: vi.fn(() => true), onDeleteArea: vi.fn(), onListArea: vi.fn(), onArchiveArea: vi.fn(), ...extra,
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
})
