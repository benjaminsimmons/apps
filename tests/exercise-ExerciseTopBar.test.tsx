// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseTopBar, type ExerciseTopBarProps } from '../src/exercise/ExerciseTopBar.tsx'

const props = (extra: Partial<ExerciseTopBarProps> = {}): ExerciseTopBarProps => ({ menuOpen: false, onMenu: vi.fn(), saveState: 'saved', ...extra })

describe('ExerciseTopBar', () => {
  it('bar', () => {
    const { container } = render(<ExerciseTopBar {...props()} />)
    const header = container.querySelector('header.topbar')
    expect(Array.from(header?.children ?? []).map((e) => e.className)).toEqual(['menu-button', 'brand', 'save-state', 'install-link', 'all-apps'])
  })
  it('menu-button', async () => {
    const onMenu = vi.fn()
    const { rerender } = render(<ExerciseTopBar {...props({ onMenu })} />)
    const closed = screen.getByRole('button', { name: 'Open menu' })
    expect(closed.getAttribute('type')).toBe('button')
    expect(closed.getAttribute('aria-controls')).toBe('exercise-nav')
    expect(closed.getAttribute('aria-expanded')).toBe('false')
    await userEvent.click(closed)
    expect(onMenu).toHaveBeenCalledTimes(1)
    rerender(<ExerciseTopBar {...props({ onMenu, menuOpen: true })} />)
    expect(screen.getByRole('button', { name: 'Close menu' }).getAttribute('aria-expanded')).toBe('true')
  })
  it('brand', () => {
    render(<ExerciseTopBar {...props()} />)
    const brand = screen.getByRole('link', { name: 'Exercise planner' })
    expect(brand.className).toBe('brand')
    expect(brand.getAttribute('href')).toBe('#/exercise')
  })
  it('save-state', () => {
    const { container, rerender } = render(<ExerciseTopBar {...props()} />)
    expect(container.querySelector('.save-state')?.textContent).toBe('Saved')
    rerender(<ExerciseTopBar {...props({ saveState: 'saving' })} />)
    expect(container.querySelector('.save-state')?.textContent).toBe('Saving…')
    rerender(<ExerciseTopBar {...props({ saveState: 'failed' })} />)
    expect(container.querySelector('.save-state')?.textContent).toBe('Not saved')
  })
  it('all-apps', () => {
    render(<ExerciseTopBar {...props()} />)
    const link = screen.getByRole('link', { name: 'All apps' })
    expect(link.className).toBe('all-apps')
    expect(link.getAttribute('href')).toBe('#/')
  })
})
