// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MENU_GUIDE_SECTIONS, MenuGuideView } from '../src/menu/MenuGuideView.tsx'

describe('MenuGuideView', () => {
  it('heading', () => {
    render(<MenuGuideView />)
    expect(screen.getByRole('heading', { level: 1, name: 'Menu planner user guide' }).id).toBe('view-title')
    expect(screen.getByText(/^Menu planner keeps your meals and what each one needs/)).toBeTruthy()
  })
  it('content', () => {
    expect(MENU_GUIDE_SECTIONS).toEqual(['Adding meals', 'Picking the week', 'Shopping', 'Best-before dates', 'The week in order',
      'Gemini, if you want it', 'Backups and moving to another device'])
    const { container } = render(<MenuGuideView />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(MENU_GUIDE_SECTIONS)
    expect(container.querySelectorAll('section > p')).toHaveLength(16)
    expect(screen.getByText('Press "Copy list" to paste the list into a note or a message.')).toBeTruthy()
    expect(screen.getByText(/^After shopping, open "Best-before dates", press "Speak the dates"/)).toBeTruthy()
    expect(screen.getByText(/^Press "Earlier" or "Later" to move a meal yourself\./)).toBeTruthy()
    expect(screen.getByText(/^With your own Gemini key in Settings, open "Suggest meals with Gemini"/)).toBeTruthy()
  })
  it('list-items', () => {
    const { container } = render(<MenuGuideView />)
    const tags = new Set(Array.from(container.querySelectorAll('section *')).map((e) => e.tagName))
    expect([...tags].sort()).toEqual(['H1', 'H2', 'P'])
  })
})
