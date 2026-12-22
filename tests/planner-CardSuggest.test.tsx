// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CardSuggest } from '../src/planner/CardSuggest.tsx'

const handlers = () => ({ onAsk: vi.fn(), onAccept: vi.fn(), onDiscard: vi.fn() })
describe('CardSuggest', () => {
  it('ask', async () => {
    const h = handlers()
    const { rerender } = render(<CardSuggest card={null} busy={false} {...h} />)
    await userEvent.click(screen.getByRole('button', { name: 'Draft a spec card with Gemini' }))
    expect(h.onAsk).toHaveBeenCalledTimes(1)
    expect(screen.getByText(/^Google is sent the same details/).textContent).toBe('Google is sent the same details as for "Suggest steps with Gemini". You see the card before it is added to the notes.')
    rerender(<CardSuggest card={null} busy {...h} />)
    expect((screen.getByRole('button', { name: 'Asking Gemini…' }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('offer', async () => {
    const h = handlers()
    render(<CardSuggest card={'# a.ts\n\n## Purpose\nP'} busy={false} {...h} />)
    const region = screen.getByRole('region', { name: 'Spec card from Gemini' })
    expect(screen.getByRole('heading', { level: 3, name: "Gemini's draft card" })).toBeTruthy()
    expect(region.querySelector('pre')?.textContent).toBe('# a.ts\n\n## Purpose\nP')
    expect(screen.getByText(/^Nothing changes until you add it/).textContent).toBe('Nothing changes until you add it. It goes at the end of the task\'s notes, under "## Spec card", where you can edit it.')
    expect(screen.queryByRole('button', { name: 'Draft a spec card with Gemini' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Add to the notes' }))
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(h.onAccept).toHaveBeenCalledTimes(1)
    expect(h.onDiscard).toHaveBeenCalledTimes(1)
  })
})
