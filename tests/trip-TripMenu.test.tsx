// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TripMenu, shortCountdown, type TripMenuProps } from '../src/trip/TripMenu.tsx'
import { emptyTrips } from '../src/trip/types.ts'
import { sampleData } from './trip-fixtures.ts'

const props = (extra: Partial<TripMenuProps> = {}): TripMenuProps => ({ data: sampleData(), today: '2027-01-10', current: 'trip:lis', ...extra })

describe('TripMenu', () => {
  it('nav', () => {
    render(<TripMenu {...props()} />)
    const nav = screen.getByRole('navigation', { name: 'Trip planner' })
    expect(nav.id).toBe('trip-menu')
    expect(nav.className).toBe('sidebar')
  })
  it('short-countdown', () => {
    expect(shortCountdown('2027-01-22', '2027-01-25', '2027-01-10')).toBe('12d')
    expect(shortCountdown('2027-01-22', '2027-01-25', '2027-01-22')).toBe('Now')
    expect(shortCountdown('2027-01-22', '2027-01-25', '2027-01-25')).toBe('Now')
    expect(shortCountdown('2027-01-22', '2027-01-25', '2027-01-26')).toBe('Done')
  })
  it('trips', () => {
    const { container, rerender } = render(<TripMenu {...props()} />)
    const links = Array.from(container.querySelectorAll('ul.lists a'))
    expect(links.map((a) => a.querySelector('.name')?.textContent)).toEqual(['Lisbon', 'Snowdonia'])
    expect(links.map((a) => a.querySelector('.count')?.textContent)).toEqual(['12d', '61d'])
    expect(links[0].getAttribute('href')).toBe('#/trip/trip/lis')
    expect(container.querySelector('h2')?.textContent).toBe('Trips')
    rerender(<TripMenu {...props({ data: emptyTrips() })} />)
    expect(container.querySelector('ul.lists')?.children.length).toBe(0)
  })
  it('new-trip', () => {
    render(<TripMenu {...props()} />)
    const link = screen.getByRole('link', { name: 'New trip' })
    expect(link.getAttribute('href')).toBe('#/trip/new')
    expect(link.closest('ul')?.className).toBe('views')
  })
  it('more-links', () => {
    const { container } = render(<TripMenu {...props()} />)
    const links = Array.from(container.querySelectorAll('ul.more a'))
    expect(links.map((a) => a.textContent)).toEqual(['Import and export', 'Settings', 'Guide', 'How it works', 'All apps'])
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#/trip/transfer', '#/trip/settings', '#/trip/guide', '#/trip/how-it-works', '#/'])
  })
  it('link-shape', () => {
    const { container } = render(<TripMenu {...props()} />)
    for (const ul of Array.from(container.querySelectorAll('ul'))) {
      for (const child of Array.from(ul.children)) expect(child.tagName).toBe('LI')
    }
    for (const a of Array.from(container.querySelectorAll('a'))) {
      expect(a.firstElementChild?.tagName.toLowerCase()).toBe('svg')
      expect(a.children[1].className).toBe('name')
    }
  })
  it('current', () => {
    const { container, rerender } = render(<TripMenu {...props()} />)
    const current = () => Array.from(container.querySelectorAll('[aria-current="page"]')).map((a) => a.querySelector('.name')?.textContent)
    expect(current()).toEqual(['Lisbon'])
    rerender(<TripMenu {...props({ current: 'settings' })} />)
    expect(current()).toEqual(['Settings'])
    rerender(<TripMenu {...props({ current: 'new' })} />)
    expect(current()).toEqual(['New trip'])
  })
  it('pick', async () => {
    const onPick = vi.fn()
    render(<TripMenu {...props({ onPick })} />)
    await userEvent.click(screen.getByRole('link', { name: 'Guide' }))
    expect(onPick).toHaveBeenCalledTimes(1)
  })
})
