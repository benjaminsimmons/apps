// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TripPage, type TripPageProps } from '../src/trip/TripPage.tsx'
import type { TripData } from '../src/trip/types.ts'
import { sampleData } from './trip-fixtures.ts'
import { usePageData } from './trip-page-data.ts'

const from = sampleData()
function Page({ id, onData, ...rest }: { id: string; onData?: (d: TripData) => void } & Partial<TripPageProps>) {
  const { data, actions } = usePageData(from, onData)
  return <TripPage data={data} trip={data.trips.find((t) => t.id === id) ?? null} today="2027-01-10" actions={actions}
    selectedId={null} onForm={() => undefined} onDeleted={() => undefined} {...rest} />
}

describe('TripPage', () => {
  it('missing', () => {
    render(<Page id="gone" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Trip not found' })).toBeTruthy()
    expect(screen.getByText('This trip no longer exists.')).toBeTruthy()
  })
  it('form', async () => {
    const onForm = vi.fn()
    render(<Page id="lis" onForm={onForm} />)
    await userEvent.click(screen.getByRole('button', { name: /Flight to Lisbon/ }))
    expect(onForm).toHaveBeenLastCalledWith({ booking: 'b1' })
    await userEvent.click(screen.getAllByRole('button', { name: /^Add/ })[0])
    expect(onForm.mock.lastCall?.[0]).toMatchObject({ booking: 'new', date: expect.stringMatching(/^2027-01-2/) as string })
  })
  it('todos', async () => {
    const onData = vi.fn<(d: TripData) => void>()
    render(<Page id="lis" onData={onData} />)
    await userEvent.click(screen.getByLabelText('Order euros'))
    expect(onData.mock.lastCall?.[0].todos.find((t) => t.id === 't1')?.done).toBe(true)
  })
  it('delete', async () => {
    const onDeleted = vi.fn()
    const onData = vi.fn<(d: TripData) => void>()
    render(<Page id="lis" onData={onData} onDeleted={onDeleted} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete trip' }))
    expect(onDeleted).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this trip' }))
    expect(onDeleted).toHaveBeenCalledTimes(1)
    expect(onData.mock.lastCall?.[0].trips.find((t) => t.id === 'lis')?.deleted).toBe(true)
  })
})
