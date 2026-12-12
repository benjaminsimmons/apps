// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MENU_HOW_SECTIONS, MenuHowItWorksView } from '../src/menu/MenuHowItWorksView.tsx'

describe('MenuHowItWorksView', () => {
  it('heading', () => {
    render(<MenuHowItWorksView />)
    expect(screen.getByRole('heading', { level: 1, name: 'How Menu planner works' }).id).toBe('view-title')
  })
  it('content', () => {
    expect(MENU_HOW_SECTIONS).toEqual(['Where your meals are kept', 'Listening for dates', 'How the week is put in order', 'What needs the internet', 'The AI helper', 'Backups'])
    const { container } = render(<MenuHowItWorksView />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(MENU_HOW_SECTIONS)
    expect(container.querySelectorAll('section > p')).toHaveLength(8)
    expect(screen.getByText("Menu planner keeps its own file, separate from the other apps', so they never mix.")).toBeTruthy()
  })
  it('plain-words', () => {
    const { container } = render(<MenuHowItWorksView />)
    for (const word of ['JSON', 'API', 'OAuth', 'localStorage', 'PWA']) expect(container.textContent ?? '').not.toContain(word)
  })
})
