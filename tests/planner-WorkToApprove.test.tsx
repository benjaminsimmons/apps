// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WorkToApprove } from '../src/planner/WorkToApprove.tsx'
import { sampleTask } from './planner-fixtures.ts'
import { doc, reviewedTask, work } from './planner-work-fixtures.ts'

afterEach(cleanup)
const walked = () => {
  const t = reviewedTask()
  return { ...t, work: { ...t.work!, documents: [...t.work!.documents, doc('walkthrough', 1, 'Open Settings.\nPress Agents.\nYou should see each role.')] } }
}

describe('planner WorkToApprove ("Planner: approve or send back from Waiting for Ben")', () => {
  it('none: with nothing waiting it says None.', () => {
    render(<WorkToApprove items={[]} onOpen={vi.fn()} onDecide={vi.fn(() => true)} />)
    expect(within(screen.getByRole('region', { name: 'Work to approve (0)' })).getByText('None.')).toBeTruthy()
  })
  it('build: a build shows its checks, Gemini\'s review line by line, and the tester\'s walkthrough; the title opens the task', async () => {
    const t = walked()
    const onOpen = vi.fn()
    render(<WorkToApprove items={[{ task: t, doc: t.work!.documents[0] }]} onOpen={onOpen} onDecide={vi.fn(() => true)} />)
    const item = screen.getByRole('article', { name: 'Add the Agents page' })
    expect(within(item).getByText('vitest: passed')).toBeTruthy()
    expect(within(item).getByRole('heading', { name: 'Build review, round 1, by Gemini' })).toBeTruthy()
    expect([within(item).getByText('Line one'), within(item).getByText('Line two')]).toHaveLength(2)
    expect(within(item).getByRole('heading', { name: 'Walkthrough: what to open, what to do, what you should see' })).toBeTruthy()
    expect(within(item).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['vitest: passed', 'Open Settings.', 'Press Agents.', 'You should see each role.'])
    await userEvent.click(within(item).getByRole('button', { name: 'Add the Agents page' }))
    expect(onOpen).toHaveBeenCalledWith('w')
  })
  it('cards: cards to approve show the cards alone, without checks or walkthrough', () => {
    const cards = doc('cards', 1, 'Card one', 'gemini')
    const t = sampleTask('c', 'tasks', { title: 'Cards', work: work({ documents: [cards] }) })
    render(<WorkToApprove items={[{ task: t, doc: cards }]} onOpen={vi.fn()} onDecide={vi.fn(() => true)} />)
    expect(screen.getByRole('heading', { name: 'Cards, round 1, by Gemini' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Checks' })).toBeNull()
  })
  it('answers: Approve answers at once; Send back asks what should change, and sends it with the comment', async () => {
    const t = reviewedTask()
    const onDecide = vi.fn(() => true)
    render(<WorkToApprove items={[{ task: t, doc: t.work!.documents[0] }]} onOpen={vi.fn()} onDecide={onDecide} />)
    await userEvent.click(screen.getByRole('button', { name: 'Approve: Add the Agents page' }))
    expect(onDecide).toHaveBeenLastCalledWith('w', 'build review', 'approve', [])
    await userEvent.click(screen.getByRole('button', { name: 'Send back: Add the Agents page' }))
    await userEvent.type(screen.getByLabelText('What should change: Add the Agents page'), 'Shorter')
    await userEvent.click(screen.getByRole('button', { name: 'Send back' }))
    expect(onDecide).toHaveBeenLastCalledWith('w', 'build review', 'send back', [{ line: 0, text: '', comment: 'Shorter' }])
    expect(screen.queryByLabelText('What should change: Add the Agents page')).toBeNull()
  })
  it('review-link: each task links to its review page, for a comment on each line', () => {
    const t = reviewedTask()
    render(<WorkToApprove items={[{ task: t, doc: t.work!.documents[0] }]} onOpen={vi.fn()} onDecide={vi.fn(() => true)} />)
    expect(screen.getByRole('link', { name: 'Review line by line: Add the Agents page' }).getAttribute('href')).toBe('#/planner/review/w?doc=build+review')
  })
  it('old-walkthrough: a walkthrough sent before the review is from an earlier build, so it is not shown', () => {
    const t = reviewedTask()
    const old = { ...doc('walkthrough', 1, 'Old steps'), submittedAt: '2027-03-01T00:00:00.000Z' }
    const withOld = { ...t, work: { ...t.work!, documents: [...t.work!.documents, old] } }
    render(<WorkToApprove items={[{ task: withOld, doc: t.work!.documents[0] }]} onOpen={vi.fn()} onDecide={vi.fn(() => true)} />)
    expect(screen.queryByText('Old steps')).toBeNull()
  })
})
