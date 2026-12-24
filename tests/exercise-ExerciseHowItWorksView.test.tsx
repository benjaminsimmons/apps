// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EXERCISE_HOW_SECTIONS, ExerciseHowItWorksView } from '../src/exercise/ExerciseHowItWorksView.tsx'

describe('ExerciseHowItWorksView', () => {
  it('heading', () => {
    render(<ExerciseHowItWorksView />)
    expect(screen.getByRole('heading', { level: 1, name: 'How Exercise planner works' }).id).toBe('view-title')
  })
  it('content', () => {
    expect(EXERCISE_HOW_SECTIONS).toEqual(['Where your plans are kept', 'Exercises, types and templates are yours to change', 'How progress is worked out',
      'What needs the internet', 'The AI helper', 'Backups'])
    const { container } = render(<ExerciseHowItWorksView />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(EXERCISE_HOW_SECTIONS)
    expect(container.querySelectorAll('section > p')).toHaveLength(14)
    expect(container.querySelectorAll('section > section')).toHaveLength(6)
    expect(screen.getByText(/^The folder is remembered, so you choose it once/)).toBeTruthy()
    expect(screen.getByText(/press "Reconnect Google Drive"/)).toBeTruthy()
    expect(screen.getByText(/in a hidden folder of your own Drive\.$/)).toBeTruthy()
    expect(screen.getByText("Exercise planner keeps its own file, separate from the other apps', so they never mix. In Google Drive the file is named with your Google address, such as you@gmail.com-exercise-planner.json.")).toBeTruthy()
    expect(screen.getByText(/^The app checks Gemini's answer\./)).toBeTruthy()
    expect(screen.getByText(/the names of your exercise types with what each counts, and, when you change a plan, that plan's days, sets and targets are sent/)).toBeTruthy()
    expect(screen.getByText(/Suggested exercises must use one of your types and a name you do not already have, and at most five are shown\./)).toBeTruthy()
  })
  it('plain-words', () => {
    const { container } = render(<ExerciseHowItWorksView />)
    for (const word of ['JSON', 'API', 'OAuth', 'localStorage', 'PWA']) expect(container.textContent ?? '').not.toContain(word)
  })
  it('ask-ai', () => {
    render(<ExerciseHowItWorksView />)
    expect(screen.getByText(/^The "Ask an AI" panel on Import and export asks Gemini only when you press/)).toBeTruthy()
  })
  it('answers', () => {
    render(<ExerciseHowItWorksView />)
    expect(screen.getByText(/^A screen Gemini builds opens in its own tab inside a sealed box: it cannot reach the internet or read your data/)).toBeTruthy()
  })
  it('update-with-ai', () => {
    render(<ExerciseHowItWorksView />)
    const text = screen.getByText(/^"Update with an AI" on a plan's page sends nothing by itself\./)
    expect(text.textContent).toContain('"Send to Gemini" sends the prompt you can read under "The prompt": what you wrote, that plan, your exercises with their types, and the last four weeks of logs.')
    expect(text.textContent).toContain('as a new version of the plan beside the old one.')
    expect(text.previousElementSibling?.textContent).toMatch(/^The "Ask an AI" panel on Import and export/)
  })
})
