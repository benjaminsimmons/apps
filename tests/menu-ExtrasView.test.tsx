// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ExtrasView, type ExtrasViewProps } from '../src/menu/ExtrasView.tsx'
import type { Extra } from '../src/menu/types.ts'

const AT = '2027-01-01T00:00:00.000Z'
const extras: Extra[] = [
  { id: 'e2', updatedAt: AT, name: 'Bread', shop: '', aisle: 'bakery' },
  { id: 'e1', updatedAt: AT, name: 'Milk', shop: 'ALDI', aisle: 'dairy' },
]
const props = (extra: Partial<ExtrasViewProps> = {}): ExtrasViewProps => ({ extras, shops: ['ALDI', 'Coles'], onAdd: vi.fn(() => true), onUpdate: vi.fn(() => true), onDelete: vi.fn(), ...extra })

describe('ExtrasView', () => {
  it('heading', () => {
    render(<ExtrasView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Extra items' }).id).toBe('view-title')
    expect(screen.getByRole('link', { name: 'Shopping list' }).getAttribute('href')).toBe('#/menu/shopping')
  })
  it('empty', () => {
    render(<ExtrasView {...props({ extras: [] })} />)
    expect(screen.getByText('No extra items yet. Add one below, or from the Shopping list.').className).toBe('empty')
  })
  it('list', async () => {
    const p = props()
    const { container } = render(<ExtrasView {...p} />)
    const rows = [...container.querySelectorAll('ul.extras > li')]
    expect(rows.map((r) => r.querySelector('.name')?.textContent)).toEqual(['Bread', 'Milk'])
    expect(rows.map((r) => r.querySelector('.facts')?.textContent)).toEqual(['Any shop, Bakery', 'ALDI, Dairy and eggs'])
    await userEvent.click(screen.getByRole('button', { name: 'Delete Milk' }))
    expect(p.onDelete).toHaveBeenCalledWith('e1')
  })
  it('change', async () => {
    const p = props()
    render(<ExtrasView {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Change Milk' }))
    const name = screen.getByLabelText('Item', { selector: '#edit-extra-name' }) as HTMLInputElement
    expect(name.value).toBe('Milk')
    expect((screen.getByLabelText('Aisle', { selector: '#edit-extra-aisle' }) as HTMLSelectElement).value).toBe('dairy')
    await userEvent.clear(name)
    await userEvent.type(name, 'Oat milk')
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }))
    expect(p.onUpdate).toHaveBeenCalledWith('e1', { name: 'Oat milk', shop: 'ALDI', aisle: 'dairy' })
    expect(screen.queryByLabelText('Item', { selector: '#edit-extra-name' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Change Bread' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByLabelText('Item', { selector: '#edit-extra-name' })).toBeNull()
    expect(p.onUpdate).toHaveBeenCalledTimes(1)
  })
  it('add', async () => {
    const p = props()
    const { container } = render(<ExtrasView {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Add an extra item' })).toBeTruthy()
    expect([...container.querySelectorAll('#new-extra-shops option')].map((o) => o.getAttribute('value'))).toEqual(['ALDI', 'Coles'])
    const aisle = screen.getByLabelText('Aisle', { selector: '#new-extra-aisle' }) as HTMLSelectElement
    expect(aisle.value).toBe('other')
    await userEvent.type(screen.getByLabelText('Item', { selector: '#new-extra-name' }), 'Toilet paper')
    await userEvent.type(screen.getByLabelText('Shop', { selector: '#new-extra-shop' }), 'Coles')
    await userEvent.click(screen.getByRole('button', { name: 'Add item' }))
    expect(p.onAdd).toHaveBeenCalledWith({ name: 'Toilet paper', shop: 'Coles', aisle: 'other' })
    expect((screen.getByLabelText('Item', { selector: '#new-extra-name' }) as HTMLInputElement).value).toBe('')
  })
})
