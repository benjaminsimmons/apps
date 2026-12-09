// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GUIDE_SECTIONS, GuideView } from '../src/planner/GuideView.tsx'

const sectionText = (container: HTMLElement, heading: string): string => {
  const h = Array.from(container.querySelectorAll('h2')).find((e) => e.textContent === heading)
  let text = ''
  let el = h?.nextElementSibling
  while (el && el.tagName !== 'H2') {
    text += ' ' + (el.textContent ?? '')
    el = el.nextElementSibling
  }
  return text
}

describe('GuideView', () => {
  it('heading', () => {
    render(<GuideView />)
    expect(screen.getByRole('heading', { level: 1, name: 'Planner user guide' }).id).toBe('view-title')
    expect(screen.getByText(/^Planner keeps your to-do lists on your phone or computer\./)).toBeTruthy()
  })
  it('sections', () => {
    expect(GUIDE_SECTIONS).toEqual([
      'Getting started', 'My Day', 'Important and Planned', 'Lists', 'Steps, due dates and notes', 'Reminders',
      'Repeating tasks', 'Moving from Microsoft To Do', 'Backups and other devices', 'Planning extras', 'Using Planner with Claude',
    ])
    render(<GuideView />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(GUIDE_SECTIONS)
  })
  it('content', () => {
    const { container } = render(<GuideView />)
    const expectations: [string, string[]][] = [
      ['Getting started', ['Add a task', 'Add to Home Screen']],
      ['My Day', ['Add to My Day']],
      ['Lists', ['New list', 'List options']],
      ['Steps, due dates and notes', ['Save changes']],
      ['Reminders', ['Download reminder', 'calendar']],
      ['Repeating tasks', ['Repeat']],
      ['Moving from Microsoft To Do', ['Ask Claude to import from Microsoft To Do', 'Tasks to import']],
      ['Backups and other devices', ['Download backup', 'Google Drive']],
      ['Planning extras', ['Show areas, priorities and Focus plans', 'Focus plan']],
      ['Using Planner with Claude', ['For AI assistants']],
    ]
    for (const [heading, phrases] of expectations) {
      const text = sectionText(container, heading)
      for (const phrase of phrases) expect(text, `${heading} mentions ${phrase}`).toContain(phrase)
    }
  })
  it('plain-words', () => {
    const { container } = render(<GuideView />)
    const text = container.textContent ?? ''
    for (const word of ['JSON', 'CSV', 'API', 'OAuth', 'localStorage', 'PWA', 'sync']) expect(text).not.toContain(word)
  })
})
