// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WorkToApprove } from '../src/planner/WorkToApprove.tsx'
import { sampleTask } from './planner-fixtures.ts'
import { doc, reviewedTask, work } from './planner-work-fixtures.ts'
import { cardsTask, TEST_LINE } from './planner-cards-fixtures.ts'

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
  it('on the test site ("Build queue: a work order waiting for review is built where Ben can open it"): once the build is on the test site the walkthrough links to it; before that it says so', () => {
    const t = walked()
    const shown = { ...t, work: { ...t.work!, checks: [...t.work!.checks, { name: 'on the test site', passed: true, at: '2027-03-05T10:00:00.000Z', output: 'test build 2306: https://github.com/o/r/pull/91' }] } }
    render(<WorkToApprove items={[{ task: shown, doc: shown.work.documents[0] }]} onOpen={vi.fn()} onDecide={vi.fn(() => true)} />)
    const link = screen.getByRole('link', { name: 'Follow the walkthrough on the test site (test build 2306)' })
    expect(link.getAttribute('href')).toBe('./')
    cleanup()
    render(<WorkToApprove items={[{ task: t, doc: t.work!.documents[0] }]} onOpen={vi.fn()} onDecide={vi.fn(() => true)} />)
    expect(screen.getByText('This build is not on the test site yet: the runner puts it there on its next pass.')).toBeTruthy()
  })
  it('cards: cards to approve show the cards alone, without checks or walkthrough', () => {
    const cards = doc('cards', 1, 'Card one', 'gemini')
    const t = sampleTask('c', 'tasks', { title: 'Cards', work: work({ documents: [cards] }) })
    render(<WorkToApprove items={[{ task: t, doc: cards }]} onOpen={vi.fn()} onDecide={vi.fn(() => true)} />)
    expect(screen.getByRole('heading', { name: 'Cards, round 1, by Gemini' })).toBeTruthy()
    expect(screen.getByText('Card one')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Checks' })).toBeNull()
  })
  it('cards-summary ("Planner: the cards approval page leads with a short summary, with the full cards folded away"): cards open on their summary, the full text shows on request, and Approve answers with it folded', async () => {
    const t = cardsTask()
    const onDecide = vi.fn(() => true)
    render(<WorkToApprove items={[{ task: t, doc: t.work!.documents[0] }]} onOpen={vi.fn()} onDecide={onDecide} />)
    const summary = within(screen.getByRole('article', { name: 'Cards' })).getByRole('group', { name: 'Summary of the cards' })
    expect(within(summary).getByText('The saved data changes, in planner-types. The cards say older files still open.')).toBeTruthy()
    expect(screen.queryByText(TEST_LINE)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Approve: Cards' }))
    expect(onDecide).toHaveBeenLastCalledWith('c', 'cards', 'approve', [])
    await userEvent.click(screen.getByRole('button', { name: 'Show the full cards and tests' }))
    expect(screen.getByText(TEST_LINE)).toBeTruthy()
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
  it('written-before-review: the runner writes the walkthrough after the build and before the review, so it shows ("Planner: show the walkthrough on Waiting for Ben when it was written before the review")', () => {
    const t = reviewedTask()
    const review = { ...t.work!.documents[0], submittedAt: '2027-03-05T10:02:00.000Z' }
    const steps = [{ ...t.work!.steps[0], at: '2027-03-05T10:00:00.000Z' }]
    const walk = { ...doc('walkthrough', 1, 'Open Settings.\nPress Agents.'), submittedAt: '2027-03-05T10:01:00.000Z' }
    const task = { ...t, work: { ...t.work!, steps, documents: [review, walk] } }
    render(<WorkToApprove items={[{ task, doc: review }]} onOpen={vi.fn()} onDecide={vi.fn(() => true)} />)
    expect(screen.getByRole('heading', { name: 'Walkthrough: what to open, what to do, what you should see' })).toBeTruthy()
    expect(screen.getByText('Press Agents.')).toBeTruthy()
  })
  it('after-fix: a walkthrough written before the latest passing fix is from the build before it, so it is not shown', () => {
    const t = reviewedTask()
    const steps = [...t.work!.steps, { ...t.work!.steps[0], role: 'fix' as const, agent: 'claude', at: '2027-03-05T11:00:00.000Z' }]
    const review = { ...doc('build review', 2, 'Fixed', 'gemini'), submittedAt: '2027-03-05T11:02:00.000Z' }
    const walk = { ...doc('walkthrough', 1, 'Steps before the fix'), submittedAt: '2027-03-05T10:01:00.000Z' }
    const task = { ...t, work: { ...t.work!, steps, documents: [t.work!.documents[0], walk, review] } }
    render(<WorkToApprove items={[{ task, doc: review }]} onOpen={vi.fn()} onDecide={vi.fn(() => true)} />)
    expect(screen.queryByText('Steps before the fix')).toBeNull()
  })
})

describe('planner WorkToApprove wording', () => {
  // "Build queue: a work order waiting for review is built where Ben can open it": an approved build is already on
  // the test site, so Approve no longer sends it on to be merged there.
  it('says what Approve and Send back now do', () => {
    render(<WorkToApprove items={[]} onOpen={() => undefined} onDecide={() => true} />)
    expect(screen.getByText('Approve accepts a build that is on the test site, and it joins Release to main; approving cards sends them on to be built. Send back returns it, with what should change, to be fixed.')).toBeTruthy()
  })
})
