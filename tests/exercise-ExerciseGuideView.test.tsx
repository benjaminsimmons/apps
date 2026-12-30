// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EXERCISE_GUIDE_SECTIONS, ExerciseGuideView } from '../src/exercise/ExerciseGuideView.tsx'

describe('ExerciseGuideView', () => {
  it('heading', () => {
    render(<ExerciseGuideView />)
    expect(screen.getByRole('heading', { level: 1, name: 'Exercise planner user guide' }).id).toBe('view-title')
    expect(screen.getByText(/^Exercise planner keeps a library of exercises, builds them into weekly plans/)).toBeTruthy()
  })
  it('content', () => {
    expect(EXERCISE_GUIDE_SECTIONS).toEqual(['Before you start', 'Starting from a template', 'Your plans', 'Logging what you did', 'Seeing your progress',
      'Your own exercises and types', 'Changing a whole plan at once', 'Drafting a plan with Gemini', 'Updating a plan with an AI', 'Sharing with someone', 'Backups and moving to another device'])
    const { container } = render(<ExerciseGuideView />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(EXERCISE_GUIDE_SECTIONS)
    expect(container.querySelectorAll('section > p')).toHaveLength(38)
    const first = screen.getByRole('heading', { level: 2, name: 'Before you start' }).nextElementSibling
    expect(first?.textContent).toBe('Check with your doctor before starting a new exercise routine, especially if you have a heart, joint or balance problem, or have not exercised for a while.')
    expect(first?.nextElementSibling?.textContent).toMatch(/^Exercise planner keeps your plans and records what you did\. It gives no medical advice,/)
    expect(screen.getByText(/^To rename an exercise, change its type, how-to or links, or delete it, open it and choose "Change this exercise"\./)).toBeTruthy()
    expect(screen.getByText(/^To have the same plans on your phone and your computer, choose "Use Google Drive"/).textContent).toContain('press Open the folder')
    expect(screen.getByText(/^The foot of every page shows the app's version/)).toBeTruthy()
    expect(screen.getByText('Copy a plan to try changes without losing the original.')).toBeTruthy()
    expect(screen.getByText(/^Gemini can only use exercises from your library\./)).toBeTruthy()
    expect(screen.getByText(/"Write with Gemini" writes them for you to check before you save, and "Find exercises with Gemini" suggests up to five new ones/)).toBeTruthy()
  })
  it('list-items', () => {
    const { container } = render(<ExerciseGuideView />)
    const tags = new Set(Array.from(container.querySelectorAll('section *')).map((e) => e.tagName))
    expect([...tags].sort()).toEqual(['H1', 'H2', 'P'])
  })
  it('ask-ai', () => {
    render(<ExerciseGuideView />)
    expect(screen.getByText(/^At the top of "Import and export", "Ask an AI" helps another AI work with your plans\./)).toBeTruthy()
  })
  it('answers', () => {
    render(<ExerciseGuideView />)
    expect(screen.getByText(/^When Gemini answers in "Ask an AI", its answer opens rather than filling the page\./).textContent).toContain('"Save this page" keeps it under "Saved pages"')
  })
  it('update-with-ai', () => {
    render(<ExerciseGuideView />)
    const heading = screen.getByRole('heading', { level: 2, name: 'Updating a plan with an AI' })
    const first = heading.nextElementSibling
    expect(first?.textContent).toMatch(/^On a plan's page, open "Update with an AI" and write what should change, or press a ready-made request: "Recovery week", "Swap around an injury or missing equipment", "Fit each session into 30 minutes", "Next week from my logs" or "Add a warm-up and cool-down"\./)
    expect(first?.nextElementSibling?.textContent).toMatch(/^Press "Copy the prompt" and paste it into any AI, or press "Open in Claude"\. With your own Gemini key you can also press "Send to Gemini"\./)
    expect(first?.nextElementSibling?.textContent).toContain('press "Read the answer"')
    const third = first?.nextElementSibling?.nextElementSibling
    expect(third?.textContent).toMatch(/^You then see each day the answer changes/)
    expect(third?.textContent).toContain('"Gentle start (version 2)", which takes the old one\'s place on the Today page')
    expect(third?.nextElementSibling?.tagName).toBe('H2')
  })
  it('one-doctor-reminder', () => {
    const { container } = render(<ExerciseGuideView />)
    const texts = Array.from(container.querySelectorAll('section > p')).map((p) => p.textContent ?? '')
    expect(texts.filter((t) => t.startsWith('Check with your doctor before starting a new exercise routine'))).toHaveLength(1)
    expect(texts.filter((t) => t.includes('It gives no medical advice'))).toHaveLength(1)
  })
})
