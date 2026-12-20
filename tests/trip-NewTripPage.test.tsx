// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { NewTripPage } from '../src/trip/NewTripPage.tsx'
import { emptyTrips, type TripData } from '../src/trip/types.ts'
import { usePageData } from './trip-page-data.ts'

const from = emptyTrips()
function Page(props: { first: boolean; onMade: (id: string) => void; onData?: (d: TripData) => void }) {
  const { actions } = usePageData(from, props.onData)
  return <NewTripPage first={props.first} actions={actions} onMade={props.onMade} />
}

describe('NewTripPage', () => {
  it('welcome', () => {
    const { rerender } = render(<Page first onMade={() => undefined} />)
    expect(screen.getByText('Welcome. Make your first trip: give it a name and pick its first and last day.')).toBeTruthy()
    rerender(<Page first={false} onMade={() => undefined} />)
    expect(screen.getByText('Give the trip a name and pick its first and last day.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Read the guide' }).getAttribute('href')).toBe('#/trip/guide')
  })
  it('make', async () => {
    const onMade = vi.fn()
    const onData = vi.fn<(d: TripData) => void>()
    render(<Page first onMade={onMade} onData={onData} />)
    await userEvent.type(screen.getByLabelText('Trip name'), 'Porto')
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2027-05-01' } })
    await userEvent.click(screen.getByRole('button', { name: 'Make trip' }))
    const made = onData.mock.lastCall?.[0].trips[0]
    expect(made?.name).toBe('Porto')
    expect(onMade).toHaveBeenCalledExactlyOnceWith(made?.id)
  })
})
