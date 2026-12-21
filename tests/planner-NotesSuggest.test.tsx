// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { NotesSuggest } from '../src/planner/NotesSuggest.tsx'

const handlers = () => ({ onAsk: vi.fn(), onAccept: vi.fn(), onDiscard: vi.fn() })
describe('NotesSuggest', () => {
  it('ask', async () => {
    const h = handlers()
    const { rerender } = render(<NotesSuggest suggestion={null} busy={false} {...h} />)
    await userEvent.click(screen.getByRole('button', { name: 'Write notes and steps with Gemini' }))
    expect(h.onAsk).toHaveBeenCalledTimes(1)
    expect(screen.getByText(/^Google is sent the task's name/).textContent).toBe("Google is sent the task's name, list, notes, \"Done when\", due date, priority, Focus plan and its goal, size and steps. You see what Gemini writes before anything is added.")
    rerender(<NotesSuggest suggestion={null} busy {...h} />)
    expect((screen.getByRole('button', { name: 'Asking Gemini…' }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('offer', async () => {
    const h = handlers()
    render(<NotesSuggest suggestion={{ notes: 'Line one.\n\nLine two.', steps: ['A', 'B'] }} busy={false} {...h} />)
    const region = screen.getByRole('region', { name: 'Notes and steps from Gemini' })
    expect(screen.getByRole('heading', { level: 3, name: 'Gemini suggests' })).toBeTruthy()
    const notes = screen.getByRole('heading', { level: 4, name: 'Suggested notes' }).nextElementSibling
    expect(Array.from(notes?.querySelectorAll(':scope > p') ?? []).map((p) => p.textContent)).toEqual(['Line one.', 'Line two.'])
    expect(Array.from(region.querySelectorAll('ol > li')).map((li) => li.textContent)).toEqual(['A', 'B'])
    expect(screen.getByText(/^Nothing changes until you add them/).textContent).toBe("Nothing changes until you add them. The notes go after the task's own notes, and the steps after its steps.")
    expect(screen.queryByRole('button', { name: 'Write notes and steps with Gemini' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Add these notes and steps' }))
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(h.onAccept).toHaveBeenCalledTimes(1)
    expect(h.onDiscard).toHaveBeenCalledTimes(1)
  })
  it('offer-parts', () => {
    render(<NotesSuggest suggestion={{ notes: '', steps: ['A'] }} busy={false} {...handlers()} />)
    expect(screen.queryByRole('heading', { name: 'Suggested notes' })).toBeNull()
    expect(screen.getByRole('heading', { level: 4, name: 'Suggested steps' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add these steps' })).toBeTruthy()
  })
  it('offer-notes-only', () => {
    render(<NotesSuggest suggestion={{ notes: 'N', steps: [] }} busy={false} {...handlers()} />)
    expect(screen.queryByRole('heading', { name: 'Suggested steps' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Add these notes' })).toBeTruthy()
  })
})
