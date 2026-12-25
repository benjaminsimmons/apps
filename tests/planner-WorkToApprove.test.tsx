// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WorkToApprove } from '../src/planner/WorkToApprove.tsx'
import { doc, reviewedTask } from './planner-work-fixtures.ts'
import { cardsTask, TEST_LINE } from './planner-cards-fixtures.ts'

afterEach(cleanup)
const review = (body: string) => {
  const t = reviewedTask()
  const d = doc('build review', 1, body, 'gemini')
  return { task: { ...t, work: { ...t.work!, documents: [d] } }, doc: d }
}

describe('planner WorkToApprove ("Planner: build reviews open as a short, structured page")', () => {
  it('none: with nothing waiting it says None., after what Approve and Send back do', () => {
    render(<WorkToApprove items={[]} onOpen={vi.fn()} />)
    expect(within(screen.getByRole('region', { name: 'Work to approve (0)' })).getByText('None.')).toBeTruthy()
    expect(screen.getByText('Press Review to see each one and answer it. Approve accepts a build that is on the test site, and it joins Release to main; approving cards sends them on to be built. Send back returns it, with what should change, to be fixed.')).toBeTruthy()
  })
  it('build: a small box with the summary, the suggestion and Review, and nothing to answer there; the title opens the task', async () => {
    const onOpen = vi.fn()
    render(<WorkToApprove items={[review('## Summary\nYou can add a photo.\n## Recommendation\nSend back: no way to remove it.\n## Details\nLong text.')]} onOpen={onOpen} />)
    const item = within(screen.getByRole('article', { name: 'Add the Agents page' }))
    expect(item.getByText('Build review, round 1, by Gemini')).toBeTruthy()
    expect(item.getByText('You can add a photo.')).toBeTruthy()
    expect(item.getByText('Reviewer suggests: send back')).toBeTruthy()
    expect(item.queryByText('Long text.')).toBeNull()
    expect(item.getByRole('link', { name: 'Review: Add the Agents page' }).getAttribute('href')).toBe('#/planner/review/w?doc=build+review')
    expect(item.getAllByRole('button')).toHaveLength(1)
    await userEvent.click(item.getByRole('button', { name: 'Add the Agents page' }))
    expect(onOpen).toHaveBeenCalledWith('w')
  })
  it('older: a review with no short summary shows its name and Review alone', () => {
    render(<WorkToApprove items={[review('Line one\nLine two')]} onOpen={vi.fn()} />)
    expect(screen.queryByText('Line one')).toBeNull()
    expect(screen.queryByText(/^Reviewer suggests/)).toBeNull()
    expect(screen.getByRole('link', { name: 'Review: Add the Agents page' })).toBeTruthy()
  })
  it('cards: cards to approve show how many there are and whether the saved data changes', () => {
    const t = cardsTask()
    render(<WorkToApprove items={[{ task: t, doc: t.work!.documents[0] }]} onOpen={vi.fn()} />)
    expect(screen.getByText('2 cards to approve before the build. The saved data changes, in planner-types. The cards say older files still open.')).toBeTruthy()
    expect(screen.queryByText(TEST_LINE)).toBeNull()
  })
})
