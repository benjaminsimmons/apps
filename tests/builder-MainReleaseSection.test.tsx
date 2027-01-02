// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MainReleaseSection } from '../src/builder/MainReleaseSection.tsx'

afterEach(cleanup)

describe('planner MainReleaseSection ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release")', () => {
  it('queued: lists each task waiting for main, and one Approve answers for all of them', async () => {
    const onApprove = vi.fn(() => true)
    render(<MainReleaseSection release={{ queued: ['Task a', 'Task b'], held: [], fixing: [], stopped: [], out: [], approved: false }} onApprove={onApprove} />)
    const region = screen.getByRole('region', { name: 'Release to main (2)' })
    expect(within(region).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Task a', 'Task b'])
    await userEvent.click(within(region).getByRole('button', { name: 'Approve the release to main' }))
    expect(onApprove).toHaveBeenCalledOnce()
  })
  it('held, approved and empty: says why there is no button', () => {
    const { rerender } = render(<MainReleaseSection release={{ queued: ['Task a'], held: ['Task w'], fixing: [], stopped: [], out: [], approved: false }} onApprove={vi.fn(() => true)} />)
    expect(screen.getByText('Held: Task w is on the test site for your review. Approve or send it back first.')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<MainReleaseSection release={{ queued: ['Task a'], held: [], fixing: ['Task w'], stopped: [], out: [], approved: false }} onApprove={vi.fn(() => true)} />)
    expect(screen.getByText('Held: Task w is being fixed or checked. Nothing for you to do: it comes back to Work to approve when ready.')).toBeTruthy()
    expect(screen.queryByText(/Approve or send/)).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<MainReleaseSection release={{ queued: ['Task a'], held: [], fixing: [], stopped: [], out: ['Task w'], approved: false }} onApprove={vi.fn(() => true)} />)
    expect(screen.getByText('Held: Task w is out of the queue and not finished. Press Start work under Taken out of the queue.')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<MainReleaseSection release={{ queued: ['Task a'], held: [], fixing: [], stopped: [], out: [], approved: true }} onApprove={vi.fn(() => true)} />)
    expect(screen.getByText('Approved: the runner releases it to main on its next pass.')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<MainReleaseSection release={{ queued: [], held: [], fixing: [], stopped: [], out: [], approved: false }} onApprove={vi.fn(() => true)} />)
    expect(screen.getByText('Nothing waits to go to main.')).toBeTruthy()
  })
})
