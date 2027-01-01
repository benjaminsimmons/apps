// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MenuTopBar, type MenuTopBarProps } from '../src/menu/MenuTopBar.tsx'

const props = (extra: Partial<MenuTopBarProps> = {}): MenuTopBarProps => ({ menuOpen: false, onMenu: vi.fn(), saveState: 'saved', ...extra })

describe('MenuTopBar', () => {
  it('bar', () => {
    const { container } = render(<MenuTopBar {...props()} />)
    const header = container.querySelector('header.topbar')
    expect(Array.from(header?.children ?? []).map((e) => e.className)).toEqual(['menu-button', 'brand', 'save-state', 'install-link', 'all-apps'])
  })
  it('menu-button', async () => {
    const onMenu = vi.fn()
    const { rerender } = render(<MenuTopBar {...props({ onMenu })} />)
    const closed = screen.getByRole('button', { name: 'Open menu' })
    expect(closed.getAttribute('type')).toBe('button')
    expect(closed.getAttribute('aria-controls')).toBe('menu-nav')
    expect(closed.getAttribute('aria-expanded')).toBe('false')
    await userEvent.click(closed)
    expect(onMenu).toHaveBeenCalledTimes(1)
    rerender(<MenuTopBar {...props({ onMenu, menuOpen: true })} />)
    expect(screen.getByRole('button', { name: 'Close menu' }).getAttribute('aria-expanded')).toBe('true')
  })
  it('brand', () => {
    render(<MenuTopBar {...props()} />)
    const brand = screen.getByRole('link', { name: 'Menu planner' })
    expect(brand.className).toBe('brand')
    expect(brand.getAttribute('href')).toBe('#/menu')
  })
  it('save-state', () => {
    const { container, rerender } = render(<MenuTopBar {...props()} />)
    expect(container.querySelector('.save-state')?.textContent).toBe('Saved')
    rerender(<MenuTopBar {...props({ saveState: 'saving' })} />)
    expect(container.querySelector('.save-state')?.textContent).toBe('Saving…')
    rerender(<MenuTopBar {...props({ saveState: 'failed' })} />)
    expect(container.querySelector('.save-state')?.textContent).toBe('Not saved')
  })
  it('all-apps', () => {
    render(<MenuTopBar {...props()} />)
    const link = screen.getByRole('link', { name: 'All apps' })
    expect(link.className).toBe('all-apps')
    expect(link.getAttribute('href')).toBe('#/')
  })
})
