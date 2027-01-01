// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TripTools, type TripToolsProps } from '../src/trip/TripTools.tsx'
import { sampleTrip } from './trip-fixtures.ts'

const props = (extra: Partial<TripToolsProps> = {}): TripToolsProps => ({ trip: sampleTrip('lis'), onSave: vi.fn(() => true), onDelete: vi.fn(), ...extra })

describe('TripTools', () => {
  it('details', () => {
    const { container } = render(<TripTools {...props()} />)
    expect(container.querySelector('details.list-tools > summary')?.textContent).toBe('Trip options')
  })
  it('edit', async () => {
    const p = props()
    render(<TripTools {...p} />)
    expect((screen.getByLabelText('Trip name') as HTMLInputElement).value).toBe('Lisbon')
    expect(screen.getByLabelText('Trip name').id).toBe('edit-trip-name')
    await userEvent.type(screen.getByLabelText('Trip name'), ' and Porto')
    await userEvent.click(screen.getByRole('button', { name: 'Save trip' }))
    expect(p.onSave).toHaveBeenCalledWith('Lisbon and Porto', '2027-01-22', '2027-01-25')
    expect(screen.getByRole('status').textContent).toBe('Trip saved.')
  })
  it('delete-confirm', async () => {
    const p = props()
    render(<TripTools {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete trip' }))
    expect(p.onDelete).not.toHaveBeenCalled()
    expect(screen.getByText('Delete this trip? Its bookings, to-dos and packing list go too.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete trip' }))
    const yes = screen.getByRole('button', { name: 'Yes, delete this trip' })
    expect(yes.className).toBe('danger')
    await userEvent.click(yes)
    expect(p.onDelete).toHaveBeenCalledTimes(1)
  })
})
