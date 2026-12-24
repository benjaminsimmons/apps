// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ReviewPage, type ReviewPageProps } from '../src/planner/ReviewPage.tsx'
import { fingerprint } from '../src/planner/decisions.ts'
import { decide } from '../src/planner/workWaiting.ts'
import { sampleData } from './planner-fixtures.ts'
import { AT, decision, reviewedTask } from './planner-work-fixtures.ts'
import { cardsBody, cardsTask } from './planner-cards-fixtures.ts'

afterEach(cleanup)
const body = 'Plan the page.\nChoice: Where does the switch go? Default: at the top\nShip it.'
const task = () => {
  const t = reviewedTask()
  return { ...t, work: { ...t.work!, documents: [{ ...t.work!.documents[0], body }] } }
}
const props = (extra: Partial<ReviewPageProps> = {}): ReviewPageProps => ({ data: sampleData([task()]), taskId: 'w', onDecide: vi.fn(() => true), onDone: vi.fn(), ...extra })

describe('planner ReviewPage ("Planner: a review page with a comment on each line")', () => {
  it('missing: a task with nothing to review says so', () => {
    render(<ReviewPage {...props({ taskId: 'nope' })} />)
    expect(screen.getByText('There is no document to review for this task.')).toBeTruthy()
  })
  it('lines: the document shows line by line, each with its own comment button, then the choices with their defaults', () => {
    render(<ReviewPage {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Review: Add the Agents page' })).toBeTruthy()
    expect(screen.getByText('Build review, round 1, by Gemini')).toBeTruthy()
    const lines = screen.getByRole('list', { name: 'The document, line by line' })
    expect(within(lines).getAllByRole('listitem')).toHaveLength(3)
    expect(within(lines).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Comment on line 1', 'Comment on line 2', 'Comment on line 3'])
    expect(screen.getByRole('heading', { level: 2, name: 'Choices' })).toBeTruthy()
    expect(screen.getByText('If you say nothing: at the top')).toBeTruthy()
  })
  it('typing: Approve and Send back are off while a comment is typed; saving it lists the comment and turns Approve on again', async () => {
    render(<ReviewPage {...props()} />)
    const approve = () => screen.getByRole('button', { name: 'Approve' }) as HTMLButtonElement
    const sendBack = () => screen.getByRole('button', { name: 'Send back' }) as HTMLButtonElement
    expect([approve().disabled, sendBack().disabled]).toEqual([false, true])
    await userEvent.click(screen.getByRole('button', { name: 'Comment on line 3' }))
    await userEvent.type(screen.getByLabelText('Your comment on line 3'), 'Not yet')
    expect([approve().disabled, sendBack().disabled]).toEqual([true, true])
    expect((screen.getByRole('button', { name: 'Comment on line 1' }) as HTMLButtonElement).disabled).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Save comment' }))
    expect(screen.getByText('Your comment: Not yet')).toBeTruthy()
    expect([approve().disabled, sendBack().disabled]).toEqual([false, false])
  })
  it('answers: Send back sends the comments with their lines, then the page is done; Approve sends none when there are none', async () => {
    const p = props()
    render(<ReviewPage {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }))
    expect(p.onDecide).toHaveBeenLastCalledWith('w', 'build review', 'approve', [])
    await userEvent.click(screen.getByRole('button', { name: 'Comment on line 1' }))
    await userEvent.type(screen.getByLabelText('Your comment on line 1'), 'Shorter')
    await userEvent.click(screen.getByRole('button', { name: 'Save comment' }))
    await userEvent.click(screen.getByRole('button', { name: 'Send back' }))
    expect(p.onDecide).toHaveBeenLastCalledWith('w', 'build review', 'send back', [{ line: 1, text: 'Plan the page.', comment: 'Shorter' }])
    expect(p.onDone).toHaveBeenCalledTimes(2)
  })
  it('answered: a round already answered says so; a refused answer does not finish the page', async () => {
    const t = task()
    const p = props({ data: sampleData([{ ...t, decisions: [decision(t.work.documents[0], 'send back')] }]), onDecide: vi.fn(() => false) })
    render(<ReviewPage {...p} />)
    expect(screen.getByRole('status').textContent).toBe('You have sent back this round. A new answer replaces it.')
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }))
    expect(p.onDone).not.toHaveBeenCalled()
  })
  it('changed: a new round coming in while the page is open turns the answers off until Ben shows it, which clears his comments', async () => {
    const p = props()
    const { rerender } = render(<ReviewPage {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Comment on line 1' }))
    await userEvent.type(screen.getByLabelText('Your comment on line 1'), 'Shorter')
    await userEvent.click(screen.getByRole('button', { name: 'Save comment' }))
    const t = task()
    const newer = { ...t, work: { ...t.work, documents: [...t.work.documents, { ...t.work.documents[0], round: 2, body: 'Rewritten.' }] } }
    rerender(<ReviewPage {...p} data={sampleData([newer])} />)
    expect(screen.getByRole('alert').textContent).toContain('This document has changed since you opened it')
    expect([(screen.getByRole('button', { name: 'Approve' }) as HTMLButtonElement).disabled, (screen.getByRole('button', { name: 'Send back' }) as HTMLButtonElement).disabled]).toEqual([true, true])
    await userEvent.click(screen.getByRole('button', { name: 'Show the new version' }))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText('Your comment: Shorter')).toBeNull()
    expect(screen.getByText('Build review, round 2, by Gemini')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }))
    expect(p.onDecide).toHaveBeenLastCalledWith('w', 'build review', 'approve', [])
  })
})

describe('planner ReviewPage cards ("Planner: the cards approval page leads with a short summary, with the full cards folded away")', () => {
  it('cards-summary: cards open on their summary; the lines show on request and cannot be hidden while a comment is open', async () => {
    render(<ReviewPage {...props({ data: sampleData([cardsTask()]), taskId: 'c', type: 'cards' })} />)
    expect(screen.getByRole('group', { name: 'Summary of the cards' })).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'The document, line by line' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Show the full cards and tests' }))
    const lines = screen.getByRole('list', { name: 'The document, line by line' })
    expect(within(lines).getAllByRole('listitem')).toHaveLength(cardsBody.split('\n').length)
    await userEvent.click(screen.getByRole('button', { name: 'Comment on line 1' }))
    expect((screen.getByRole('button', { name: 'Hide the full cards and tests' }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('cards-whole: approving from the summary, with the lines never opened, records the fingerprint of the whole document', async () => {
    const data = sampleData([cardsTask()])
    let after = data
    const onDecide: ReviewPageProps['onDecide'] = (id, type, answer, comments) => { after = decide(data, id, type, answer, comments, new Date(AT)); return true }
    render(<ReviewPage data={data} taskId="c" type="cards" onDecide={onDecide} onDone={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }))
    expect(after.tasks.find((t) => t.id === 'c')?.decisions?.at(-1)).toMatchObject({ documentType: 'cards', round: 1, answer: 'approve', fingerprint: fingerprint(cardsBody) })
  })
})
