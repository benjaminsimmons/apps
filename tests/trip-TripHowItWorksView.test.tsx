// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TRIP_HOW_SECTIONS, TripHowItWorksView } from '../src/trip/TripHowItWorksView.tsx'

describe('TripHowItWorksView', () => {
  it('heading', () => {
    render(<TripHowItWorksView />)
    expect(screen.getByRole('heading', { level: 1, name: 'How Trip planner works' }).id).toBe('view-title')
  })
  it('content', () => {
    expect(TRIP_HOW_SECTIONS).toEqual(['Where your trips are kept', 'What needs the internet', 'Who can see your trips', 'The AI helper', 'Backups', 'Working with Claude'])
    const { container } = render(<TripHowItWorksView />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(TRIP_HOW_SECTIONS)
    expect(container.querySelectorAll('section > p')).toHaveLength(7)
    expect(screen.getByText('Trip planner keeps its own file, separate from Planner\'s, so the two apps never mix.')).toBeTruthy()
  })
  it('plain-words', () => {
    const { container } = render(<TripHowItWorksView />)
    for (const word of ['JSON', 'API', 'OAuth', 'localStorage', 'PWA']) expect(container.textContent ?? '').not.toContain(word)
  })
})
