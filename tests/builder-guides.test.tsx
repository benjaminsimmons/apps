// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BuilderGuideView } from '../src/builder/BuilderGuideView.tsx'
import { BuilderHowItWorksView } from '../src/builder/BuilderHowItWorksView.tsx'

const headings = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('App Builder guide', () => {
  it('sections and words', () => {
    const { container } = render(<BuilderGuideView />)
    expect(screen.getByRole('heading', { level: 1, name: 'App Builder user guide' }).id).toBe('view-title')
    expect(headings()).toEqual(['Getting started', 'Tasks, lists and search', 'Start work', 'Waiting for you', 'Plan and review a sprint', 'Agents', 'Branches and GitHub'])
    for (const part of ['It is off unless you switch it on in Settings, or your file already has a work order.', 'press "Start work" in its details', '"Start work on all" there starts every such task', 'press "In sprint" or "Not in sprint"',
      'with who does each role from the Agents page', '"Approve the release to main"', 'press "Write a release note" under it, type a sentence', 'shows no carried-over tasks', '"Draft a spec card with Gemini"']) expect(container.textContent).toContain(part)
    expect(container.textContent).not.toMatch(/\bBen\b/)
    for (const word of ['JSON', 'API', 'OAuth', 'localStorage', 'PWA']) expect(container.textContent).not.toContain(word)
  })
})

describe('How App Builder works', () => {
  it('sections and words', () => {
    const { container } = render(<BuilderHowItWorksView />)
    expect(screen.getByRole('heading', { level: 1, name: 'How App Builder works' }).id).toBe('view-title')
    expect(headings()).toEqual(['Where your tasks are kept', 'Work orders', 'What is sent, and where', 'What needs the internet'])
    expect(screen.getByText(/^Start work writes a work order/).textContent).toContain('App Builder itself starts no agent.')
    expect(screen.getByText(/^Coding with AI is a switch/).textContent).toContain('no agent can switch it')
    expect(container.textContent).toContain('An answer found in an agent\'s copy is dropped.')
    expect(container.textContent).not.toMatch(/\bBen\b/)
  })
})
