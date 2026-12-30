// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TRIP_GUIDE_SECTIONS, TripGuideView } from '../src/trip/TripGuideView.tsx'

describe('TripGuideView', () => {
  it('heading', () => {
    render(<TripGuideView />)
    expect(screen.getByRole('heading', { level: 1, name: 'Trip planner user guide' }).id).toBe('view-title')
    expect(screen.getByText(/^Trip planner keeps every booking for a trip in one place/)).toBeTruthy()
  })
  it('content', () => {
    expect(TRIP_GUIDE_SECTIONS).toEqual(['Making a trip', 'Adding bookings', 'Still to book', 'Costs and a budget', 'To do', 'Packing list',
      'Filling in a booking from an email', 'Sharing with someone', 'Backups and moving to another device', 'Using Trip planner with Claude'])
    const { container } = render(<TripGuideView />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(TRIP_GUIDE_SECTIONS)
    expect(container.querySelectorAll('section > p')).toHaveLength(28)
    expect(screen.getByText('Tap a booking to change it or delete it.')).toBeTruthy()
    expect(screen.getByText(/^On "Import and export", press "Open Claude", or press "Copy prompt for Claude" and paste it into Claude\./)).toBeTruthy()
    expect(screen.getByText(/^To have the same trips on your phone and your computer, choose "Use Google Drive"/).textContent).toContain('press Open the folder')
    expect(screen.getByText(/^The foot of every page shows the app's version/)).toBeTruthy()
    expect(screen.getByText(/^Untick "Already booked" for something you still need to book/)).toBeTruthy()
  })
  it('list-items', () => {
    const { container } = render(<TripGuideView />)
    const tags = new Set(Array.from(container.querySelectorAll('section *')).map((e) => e.tagName))
    expect([...tags].sort()).toEqual(['H1', 'H2', 'P'])
  })
  it('answers', () => {
    render(<TripGuideView />)
    expect(screen.getByText(/^"Ask an AI", at the top of "Import and export", writes a request about your trips for any AI\./).textContent).toContain('"Save this page" keeps it under "Saved pages"')
  })
})
