// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TopBar, type TopBarProps } from '../src/planner/TopBar.tsx'

const props = (extra: Partial<TopBarProps> = {}): TopBarProps => ({
  menuOpen: false, onMenu: vi.fn(), saveState: 'saved', query: '', onSearch: vi.fn(() => undefined), ...extra,
})

describe('TopBar', () => {
  it('bar', () => {
    const { container } = render(<TopBar {...props()} />)
    const header = container.querySelector('header.topbar')
    expect(header).toBeTruthy()
    expect(Array.from(header?.children ?? []).map((e) => e.className)).toEqual(['menu-button', 'brand', 'search', 'save-state', 'all-apps'])
  })
  it('menu-button', async () => {
    const onMenu = vi.fn()
    const { rerender } = render(<TopBar {...props({ onMenu })} />)
    const closed = screen.getByRole('button', { name: 'Open menu' })
    expect(closed.getAttribute('type')).toBe('button')
    expect(closed.getAttribute('aria-controls')).toBe('planner-menu')
    expect(closed.getAttribute('aria-expanded')).toBe('false')
    expect(closed.querySelector('svg path')?.getAttribute('d')).toBe('M4 6h16M4 12h16M4 18h16')
    await userEvent.click(closed)
    expect(onMenu).toHaveBeenCalledTimes(1)
    rerender(<TopBar {...props({ onMenu, menuOpen: true })} />)
    const open = screen.getByRole('button', { name: 'Close menu' })
    expect(open.getAttribute('aria-expanded')).toBe('true')
    expect(open.querySelector('svg path')?.getAttribute('d')).toBe('M6 6l12 12M18 6L6 18')
  })
  it('follow-query', async () => {
    const { rerender } = render(<TopBar {...props({ query: 'number' })} />)
    const box = screen.getByLabelText('Search tasks') as HTMLInputElement
    expect(box.value).toBe('number')
    rerender(<TopBar {...props({ query: '' })} />)
    expect(box.value).toBe('')
    await userEvent.type(box, 'milk')
    rerender(<TopBar {...props({ query: '' })} />)
    expect(box.value).toBe('milk')
    rerender(<TopBar {...props({ query: 'bread' })} />)
    expect(box.value).toBe('bread')
  })
  it('brand', () => {
    render(<TopBar {...props()} />)
    const brand = screen.getByRole('link', { name: 'Planner' })
    expect(brand.className).toBe('brand')
    expect(brand.getAttribute('href')).toBe('#/planner/my-day')
  })
  it('search', async () => {
    const onSearch = vi.fn()
    const { container } = render(<TopBar {...props({ onSearch, query: 'milk' })} />)
    expect(screen.getByRole('search').className).toBe('search')
    const box = screen.getByLabelText('Search tasks') as HTMLInputElement
    expect(box.id).toBe('search')
    expect(box.type).toBe('search')
    expect(box.placeholder).toBe('Search tasks')
    expect(box.hasAttribute('required')).toBe(false)
    expect(box.value).toBe('milk')
    expect(container.querySelector('label[for="search"]')?.className).toBe('sr-only')
    expect(container.querySelector('form.search svg')).toBeTruthy()
    await userEvent.clear(box)
    await userEvent.type(box, ' bins {Enter}')
    expect(onSearch).toHaveBeenCalledWith(' bins ')
  })
  it('save-state', () => {
    const { container, rerender } = render(<TopBar {...props()} />)
    const state = () => container.querySelector('span.save-state')
    expect(state()?.textContent).toBe('Saved')
    expect(state()?.hasAttribute('role')).toBe(false)
    rerender(<TopBar {...props({ saveState: 'saving' })} />)
    expect(state()?.textContent).toBe('Saving…')
    rerender(<TopBar {...props({ saveState: 'failed' })} />)
    expect(state()?.textContent).toBe('Not saved')
  })
  it('all-apps', () => {
    render(<TopBar {...props()} />)
    const apps = screen.getByRole('link', { name: 'All apps' })
    expect(apps.className).toBe('all-apps')
    expect(apps.getAttribute('href')).toBe('#/')
    expect(apps.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })
})
