// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TopBar, type TopBarProps } from '../src/shared/TopBar.tsx'

const props = (extra: Partial<TopBarProps> = {}): TopBarProps => ({
  menuOpen: false, onMenu: vi.fn(), saveState: 'saved', brand: 'Sample planner', brandHref: '#/sample', controls: 'sample-nav', ...extra,
})

describe('shared TopBar', () => {
  it('bar', () => {
    const { container } = render(<TopBar {...props()} />)
    const header = container.querySelector('header.topbar')
    expect(Array.from(header?.children ?? []).map((e) => e.className)).toEqual(['menu-button', 'brand', 'save-state', 'install-link', 'all-apps'])
  })
  it('install: a link to the install steps, always in sight', () => {
    render(<TopBar {...props()} />)
    const link = screen.getByRole('link', { name: 'Install this app' })
    expect(link.getAttribute('href')).toBe('#/install')
    expect(link.textContent).toBe('Install')
  })
  it('menu-button', async () => {
    const onMenu = vi.fn()
    const { rerender } = render(<TopBar {...props({ onMenu })} />)
    const closed = screen.getByRole('button', { name: 'Open menu' })
    expect(closed.getAttribute('type')).toBe('button')
    expect(closed.getAttribute('aria-controls')).toBe('sample-nav')
    expect(closed.getAttribute('aria-expanded')).toBe('false')
    expect(closed.querySelector('svg path')?.getAttribute('d')).toBe('M4 6h16M4 12h16M4 18h16')
    await userEvent.click(closed)
    expect(onMenu).toHaveBeenCalledTimes(1)
    rerender(<TopBar {...props({ onMenu, menuOpen: true })} />)
    const open = screen.getByRole('button', { name: 'Close menu' })
    expect(open.getAttribute('aria-expanded')).toBe('true')
    expect(open.querySelector('svg path')?.getAttribute('d')).toBe('M6 6l12 12M18 6L6 18')
  })
  it('brand', () => {
    render(<TopBar {...props({ brand: 'Other planner', brandHref: '#/other' })} />)
    const brand = screen.getByRole('link', { name: 'Other planner' })
    expect(brand.className).toBe('brand')
    expect(brand.getAttribute('href')).toBe('#/other')
  })
  it('slot', () => {
    const { container } = render(<TopBar {...props()}><form role="search" className="search" /></TopBar>)
    const header = container.querySelector('header.topbar')
    expect(Array.from(header?.children ?? []).map((e) => e.className)).toEqual(['menu-button', 'brand', 'search', 'save-state', 'install-link', 'all-apps'])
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
    const link = screen.getByRole('link', { name: 'All apps' })
    expect(link.className).toBe('all-apps')
    expect(link.getAttribute('href')).toBe('#/')
    expect(link.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })
})
