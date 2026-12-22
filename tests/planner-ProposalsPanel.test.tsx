// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ProposalsPanel } from '../src/planner/ProposalsPanel.tsx'
import { addProposal } from '../src/planner/proposals.ts'
import { sampleData } from './planner-fixtures.ts'

const NOW = new Date('2027-01-04T09:00:00.000Z')

describe('ProposalsPanel', () => {
  it('empty: with none waiting it says what the section is for', () => {
    render(<ProposalsPanel data={sampleData()} onAccept={vi.fn()} onDismiss={vi.fn()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Proposed changes' })).toBeTruthy()
    expect(screen.getByText(/^No changes are proposed\./).textContent).toBe(
      'No changes are proposed. When Claude or Gemini proposes a change to a setting, a task layout or a saved search, it waits here and changes nothing until you press Accept.')
  })

  it('list: each proposal shows in plain words with Claude\'s reason, an Accept and a Dismiss button', async () => {
    const data = addProposal(sampleData(), { kind: 'setting', setting: 'extras', value: true }, 'You asked for Focus plans.', 'p1', NOW)
    const onAccept = vi.fn()
    const onDismiss = vi.fn()
    render(<ProposalsPanel data={data} onAccept={onAccept} onDismiss={onDismiss} />)
    expect(screen.getByText('Turn the planning extras on.')).toBeTruthy()
    expect(screen.getByText("Proposed by Claude. Claude's reason: You asked for Focus plans.")).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Accept: Turn the planning extras on.' }))
    expect(onAccept).toHaveBeenCalledWith('p1')
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss: Turn the planning extras on.' }))
    expect(onDismiss).toHaveBeenCalledWith('p1')
  })

  it('by: each proposal says who proposed it, Claude or Gemini', () => {
    // "Allow Gemini to alter settings"
    let data = addProposal(sampleData(), { kind: 'setting', setting: 'extras', value: true }, '', 'p1', NOW)
    data = addProposal(data, { kind: 'setting', setting: 'moveButtons', value: true }, 'You asked to move tasks by button.', 'p2', NOW, 'gemini')
    const { container } = render(<ProposalsPanel data={data} onAccept={vi.fn()} onDismiss={vi.fn()} />)
    expect(Array.from(container.querySelectorAll('ul.proposals p.hint')).map((p) => p.textContent)).toEqual([
      'Proposed by Claude.', "Proposed by Gemini. Gemini's reason: You asked to move tasks by button."])
  })
})
