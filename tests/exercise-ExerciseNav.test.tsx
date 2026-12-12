// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseNav, type ExerciseNavProps } from '../src/exercise/ExerciseNav.tsx'

const props = (extra: Partial<ExerciseNavProps> = {}): ExerciseNavProps => ({ plans: 2, exercises: 5, current: 'today', ...extra })

describe('ExerciseNav', () => {
  it('nav', () => {
    render(<ExerciseNav {...props()} />)
    const nav = screen.getByRole('navigation', { name: 'Exercise planner' })
    expect(nav.id).toBe('exercise-nav')
    expect(nav.className).toBe('sidebar')
  })
  it('views', () => {
    const { container } = render(<ExerciseNav {...props()} />)
    const links = Array.from(container.querySelectorAll('ul.views a'))
    expect(links.map((a) => a.querySelector('.name')?.textContent)).toEqual(['Today', 'Plans', 'Exercises', 'Progress'])
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#/exercise', '#/exercise/plans', '#/exercise/library', '#/exercise/progress'])
    expect(links.map((a) => a.querySelector('.count')?.textContent ?? null)).toEqual([null, '2', '5', null])
  })
  it('more-links', () => {
    const { container } = render(<ExerciseNav {...props()} />)
    const links = Array.from(container.querySelectorAll('ul.more a'))
    expect(links.map((a) => a.textContent)).toEqual(['Templates', 'Exercise types', 'Import and export', 'Settings', 'Guide', 'How it works', 'All apps'])
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#/exercise/templates', '#/exercise/types', '#/exercise/transfer', '#/exercise/settings', '#/exercise/guide', '#/exercise/how-it-works', '#/'])
  })
  it('link-shape', () => {
    const { container } = render(<ExerciseNav {...props()} />)
    for (const ul of Array.from(container.querySelectorAll('ul'))) {
      for (const child of Array.from(ul.children)) expect(child.tagName).toBe('LI')
    }
    for (const a of Array.from(container.querySelectorAll('a'))) {
      expect(a.firstElementChild?.tagName.toLowerCase()).toBe('svg')
      expect(a.children[1].className).toBe('name')
    }
  })
  it('current', () => {
    const { container, rerender } = render(<ExerciseNav {...props()} />)
    const current = (): (string | null | undefined)[] => Array.from(container.querySelectorAll('[aria-current="page"]')).map((a) => a.querySelector('.name')?.textContent)
    expect(current()).toEqual(['Today'])
    rerender(<ExerciseNav {...props({ current: 'library' })} />)
    expect(current()).toEqual(['Exercises'])
    rerender(<ExerciseNav {...props({ current: 'types' })} />)
    expect(current()).toEqual(['Exercise types'])
  })
  it('pick', async () => {
    const onPick = vi.fn()
    render(<ExerciseNav {...props({ onPick })} />)
    await userEvent.click(screen.getByRole('link', { name: 'Guide' }))
    expect(onPick).toHaveBeenCalledTimes(1)
  })
})
