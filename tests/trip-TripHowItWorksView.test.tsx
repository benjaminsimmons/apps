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
    expect(container.querySelectorAll('section > p')).toHaveLength(10)
    expect(screen.getByText(/^The folder is remembered, so you choose it once/)).toBeTruthy()
    expect(screen.getByText(/press "Reconnect Google Drive"/)).toBeTruthy()
    expect(screen.getByText(/^Only opening Trip planner for the first time, syncing with Google Drive if you choose it/)).toBeTruthy()
    expect(screen.getByText(/in a hidden folder of your own Drive\.$/)).toBeTruthy()
    expect(screen.getByText('Trip planner keeps its own file, separate from the other apps\', so they never mix. In Google Drive the file is named with your Google address, such as you@gmail.com-trip-planner.json.')).toBeTruthy()
  })
  it('plain-words', () => {
    const { container } = render(<TripHowItWorksView />)
    for (const word of ['JSON', 'API', 'OAuth', 'localStorage', 'PWA']) expect(container.textContent ?? '').not.toContain(word)
  })
  it('answers', () => {
    render(<TripHowItWorksView />)
    expect(screen.getByText(/^"Ask an AI" sends Gemini only the parts you tick under "What it may see"/).textContent).toContain('inside a sealed box')
  })
})
