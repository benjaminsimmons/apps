// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ShopsList, type ShopsListProps } from '../src/menu/ShopsList.tsx'

const props = (extra: Partial<ShopsListProps> = {}): ShopsListProps => ({
  shops: ['ALDI', 'Coles', 'Woolworths'], onAdd: vi.fn(() => true), onRename: vi.fn(() => true), onMove: vi.fn(), onDelete: vi.fn(), ...extra,
})

describe('ShopsList', () => {
  it('heading', () => {
    const { container } = render(<ShopsList {...props()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Shops' }).id).toBe('shops-title')
    expect(container.querySelector('section.shops')?.getAttribute('aria-labelledby')).toBe('shops-title')
    expect(screen.getByText(/^Your shops, in the order you want them\./).textContent).toContain('A shop you type there that is not on the list is added to it.')
  })
  it('list', () => {
    const { container } = render(<ShopsList {...props()} />)
    expect(Array.from(container.querySelectorAll('ol.shop-list li .name')).map((n) => n.textContent)).toEqual(['ALDI', 'Coles', 'Woolworths'])
    expect((screen.getByRole('button', { name: 'Move ALDI up' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Move ALDI down' }) as HTMLButtonElement).disabled).toBe(false)
    expect((screen.getByRole('button', { name: 'Move Woolworths down' }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('empty', () => {
    const { container } = render(<ShopsList {...props({ shops: [] })} />)
    expect(container.querySelector('p.empty')?.textContent).toBe("No shops yet. Add one below, or type one in an ingredient's Shop box.")
    expect(container.querySelector('ol.shop-list')).toBeNull()
  })
  it('move-and-remove', async () => {
    const p = props()
    render(<ShopsList {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Move Coles up' }))
    expect(p.onMove).toHaveBeenCalledWith('Coles', -1)
    await userEvent.click(screen.getByRole('button', { name: 'Move Coles down' }))
    expect(p.onMove).toHaveBeenLastCalledWith('Coles', 1)
    await userEvent.click(screen.getByRole('button', { name: 'Remove Woolworths' }))
    expect(p.onDelete).toHaveBeenCalledWith('Woolworths')
  })
  it('rename', async () => {
    const p = props()
    render(<ShopsList {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Rename ALDI' }))
    const box = screen.getByLabelText('New name for ALDI') as HTMLInputElement
    expect(box.value).toBe('ALDI')
    expect(document.activeElement).toBe(box)
    await userEvent.clear(box)
    await userEvent.type(box, 'Aldi')
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
    expect(p.onRename).toHaveBeenCalledWith('ALDI', 'Aldi')
    expect(screen.queryByLabelText('New name for ALDI')).toBeNull()
  })
  it('rename-failed-and-cancel', async () => {
    render(<ShopsList {...props({ onRename: vi.fn(() => false) })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Rename Coles' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
    expect(screen.getByLabelText('New name for Coles')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByLabelText('New name for Coles')).toBeNull()
  })
  it('add', async () => {
    const p = props()
    render(<ShopsList {...p} />)
    const box = screen.getByLabelText('New shop') as HTMLInputElement
    await userEvent.type(box, 'IGA')
    await userEvent.click(screen.getByRole('button', { name: 'Add shop' }))
    expect(p.onAdd).toHaveBeenCalledWith('IGA')
    expect(box.value).toBe('')
  })
  it('add-failed', async () => {
    render(<ShopsList {...props({ onAdd: vi.fn(() => false) })} />)
    const box = screen.getByLabelText('New shop') as HTMLInputElement
    await userEvent.type(box, 'coles')
    await userEvent.click(screen.getByRole('button', { name: 'Add shop' }))
    expect(box.value).toBe('coles')
  })
})
