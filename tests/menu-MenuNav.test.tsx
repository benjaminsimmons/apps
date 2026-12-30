// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MenuNav, type MenuNavProps } from '../src/menu/MenuNav.tsx'

const props = (extra: Partial<MenuNavProps> = {}): MenuNavProps => ({ picked: 4, meals: 5, current: 'week', ...extra })

describe('MenuNav', () => {
  it('nav', () => {
    render(<MenuNav {...props()} />)
    const nav = screen.getByRole('navigation', { name: 'Menu planner' })
    expect(nav.id).toBe('menu-nav')
    expect(nav.className).toBe('sidebar')
  })
  it('views', () => {
    const { container } = render(<MenuNav {...props()} />)
    const links = Array.from(container.querySelectorAll('ul.views a'))
    expect(links.map((a) => a.querySelector('.name')?.textContent)).toEqual(['This week', 'Pick meals', 'Shopping list', 'Scan a receipt', 'Extra items', 'Best-before dates', 'Meals', 'Freezer snacks', 'Takeaways nearby'])
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#/menu', '#/menu/pick', '#/menu/shopping', '#/menu/receipt', '#/menu/extras', '#/menu/dates', '#/menu/meals', '#/menu/freezer', '#/menu/takeaways'])
    expect(links.map((a) => a.querySelector('.count')?.textContent ?? null)).toEqual([null, '4/7', null, null, null, null, '5', null, null])
  })
  it('more-links', () => {
    const { container } = render(<MenuNav {...props()} />)
    const links = Array.from(container.querySelectorAll('ul.more a'))
    expect(links.map((a) => a.textContent)).toEqual(['Change meals in bulk', 'Import and export', 'Settings', 'Guide', 'How it works', 'All apps'])
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#/menu/bulk', '#/menu/transfer', '#/menu/settings', '#/menu/guide', '#/menu/how-it-works', '#/'])
  })
  it('link-shape', () => {
    const { container } = render(<MenuNav {...props()} />)
    for (const ul of Array.from(container.querySelectorAll('ul'))) {
      for (const child of Array.from(ul.children)) expect(child.tagName).toBe('LI')
    }
    for (const a of Array.from(container.querySelectorAll('a'))) {
      expect(a.firstElementChild?.tagName.toLowerCase()).toBe('svg')
      expect(a.children[1].className).toBe('name')
    }
  })
  it('current', () => {
    const { container, rerender } = render(<MenuNav {...props()} />)
    const current = (): (string | null | undefined)[] => Array.from(container.querySelectorAll('[aria-current="page"]')).map((a) => a.querySelector('.name')?.textContent)
    expect(current()).toEqual(['This week'])
    rerender(<MenuNav {...props({ current: 'dates' })} />)
    expect(current()).toEqual(['Best-before dates'])
    rerender(<MenuNav {...props({ current: 'how-it-works' })} />)
    expect(current()).toEqual(['How it works'])
  })
  it('pick', async () => {
    const onPick = vi.fn()
    render(<MenuNav {...props({ onPick })} />)
    await userEvent.click(screen.getByRole('link', { name: 'Guide' }))
    expect(onPick).toHaveBeenCalledTimes(1)
  })
  it('hide-button', async () => {
    const { container, rerender } = render(<MenuNav {...props()} />)
    expect(container.querySelector('button')).toBeNull()
    const onHide = vi.fn()
    rerender(<MenuNav {...props({ onHide })} />)
    const button = screen.getByRole('button', { name: 'Hide menu' })
    expect(button.className).toBe('nav-hide secondary')
    expect(button.getAttribute('type')).toBe('button')
    expect(button.getAttribute('aria-controls')).toBe('menu-nav')
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(container.querySelector('nav > button.nav-hide + ul.views')).toBeTruthy()
    await userEvent.click(button)
    expect(onHide).toHaveBeenCalledTimes(1)
  })
  it('takeaways', () => {
    const { container, rerender } = render(<MenuNav {...props()} />)
    const link = screen.getByRole('link', { name: 'Takeaways nearby' })
    expect(link.getAttribute('href')).toBe('#/menu/takeaways')
    expect(container.querySelector('ul.views > li:last-child a')).toBe(link)
    expect(link.querySelector('.count')).toBeNull()
    expect(link.hasAttribute('aria-current')).toBe(false)
    rerender(<MenuNav {...props({ current: 'takeaways' })} />)
    expect(screen.getByRole('link', { name: 'Takeaways nearby' }).getAttribute('aria-current')).toBe('page')
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1)
  })
})
