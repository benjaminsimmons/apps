// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ReviewPage, type ReviewPageProps } from '../src/builder/ReviewPage.tsx'
import { fingerprint } from '../src/planner/decisions.ts'
import { decide } from '../src/planner/workWaiting.ts'
import { sampleData } from './planner-fixtures.ts'
import { AT, decision, doc, onTestTask, reviewedTask } from './planner-work-fixtures.ts'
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
    const lines = screen.getByRole('group', { name: 'The document, line by line' })
    expect(within(lines).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Comment on line 1', 'Comment on line 2', 'Comment on line 3'])
    expect(screen.getByRole('heading', { level: 2, name: 'Choices' })).toBeTruthy()
    expect(screen.getByText('If you say nothing: at the top')).toBeTruthy()
  })
  it('typing: Approve and Send back are off while a comment is typed; saving it lists the comment and turns Approve on again', async () => {
    render(<ReviewPage {...props()} />)
    const approve = () => screen.getByRole('button', { name: 'Approve' }) as HTMLButtonElement
    const sendBack = () => screen.getByRole('button', { name: /^Send back/ }) as HTMLButtonElement
    expect([approve().disabled, sendBack().disabled]).toEqual([false, false])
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
    await userEvent.click(screen.getByRole('button', { name: 'Send back with 1 comment' }))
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
    expect([(screen.getByRole('button', { name: 'Approve' }) as HTMLButtonElement).disabled, (screen.getByRole('button', { name: 'Send back with 1 comment' }) as HTMLButtonElement).disabled]).toEqual([true, true])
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
    expect(screen.queryByRole('group', { name: 'The document, line by line' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Show the full cards and tests' }))
    const lines = screen.getByRole('group', { name: 'The document, line by line' })
    expect(within(lines).getAllByRole('heading', { name: 'Purpose' })).toHaveLength(2)   // each card is laid out, not shown as code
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

const structured = '## Summary\nYou can add a photo to a task.\n\n## Recommendation\nApprove: every check passed.\n\n## Check before you answer\n- An image cannot be removed yet.\n- It looks like a **file picker**.\n\n## What was built\n- `AddImage.tsx`: the button.\n\n## Details\n| Check | Result |\n|---|---|\n| Lint | Passed |'
const build = (text = structured) => {
  const t = onTestTask()
  const review = { ...t.work!.documents[0], body: text }
  return { ...t, work: { ...t.work!, documents: [review, doc('walkthrough', 1, '## What to open\nAny task.\n\n## What to do\n1. Press Add image.\n2. Choose a photo.\n\n## What you should see\n- The photo.\n\nCards checked: planner-AddImage')] } }
}

describe('planner ReviewPage build reviews ("Planner: build reviews open as a short, structured page")', () => {
  afterEach(() => { vi.unstubAllGlobals() })
  const parts = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent?.replace(/^[▸▾] /, ''))
  it('build: the short parts show first, in order, and the rest is folded away', async () => {
    render(<ReviewPage {...props({ data: sampleData([build()]) })} />)
    expect(parts()).toEqual(['Summary', 'Try it', 'Check before you answer', 'Checks: 2 passed', 'What was built (1)', 'Full review, line by line'])
    expect(screen.getByText('You can add a photo to a task.')).toBeTruthy()
    expect(screen.getByText('Reviewer suggests: approve')).toBeTruthy()
    const tryIt = within(screen.getByRole('region', { name: 'Try it' }))
    expect(tryIt.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Press Add image.', 'Choose a photo.', 'The photo.'])
    expect(tryIt.getByRole('link', { name: 'Open the test site (test build 2306)' }).getAttribute('href')).toBe(window.location.origin + '/')
    expect(screen.queryByRole('table')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /Full review, line by line/ }))
    expect(screen.getByRole('columnheader', { name: 'Result' })).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/\*\*|\|---|## /)
  })
  it('wide: with room for two columns the checks are open and come after Try it', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    render(<ReviewPage {...props({ data: sampleData([build()]) })} />)
    expect(parts()).toEqual(['Summary', 'Check before you answer', 'What was built (1)', 'Full review, line by line', 'Try it', 'Checks: 2 passed'])
    expect(screen.getAllByText('Passed')).toHaveLength(2)
  })
  it('points: a comment on a point goes back with its line, and anything else goes back about the whole build', async () => {
    const p = props({ data: sampleData([build()]) })
    render(<ReviewPage {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Comment on “An image cannot be removed yet.”' }))
    await userEvent.type(screen.getByRole('textbox', { name: /^Your comment on/ }), 'Add Remove')
    await userEvent.click(screen.getByRole('button', { name: 'Save comment' }))
    await userEvent.type(screen.getByLabelText('Anything else to change'), 'Bigger button')
    expect([screen.getByRole('button', { name: 'Approve' }).className, screen.getByRole('button', { name: 'Send back with 2 comments' }).className]).toEqual(['secondary', ''])   // the likely answer stands out
    await userEvent.click(screen.getByRole('button', { name: 'Send back with 2 comments' }))
    expect(p.onDecide).toHaveBeenLastCalledWith('w', 'build review', 'send back', [
      { line: 8, text: '- An image cannot be removed yet.', comment: 'Add Remove' }, { line: 0, text: '', comment: 'Bigger button' }])
  })
  it('asks: Send back with nothing said asks what should change and sends nothing', async () => {
    const p = props({ data: sampleData([build()]) })
    render(<ReviewPage {...p} />)
    expect(screen.queryByLabelText('Anything else to change')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Send back' }))
    expect(screen.getByRole('alert').textContent).toBe('Say what should change, then press Send back.')
    expect(document.activeElement).toBe(screen.getByLabelText('Anything else to change'))
    expect(p.onDecide).not.toHaveBeenCalled()
  })
  it('failed: a failed check opens the checks', () => {
    const t = build()
    render(<ReviewPage {...props({ data: sampleData([{ ...t, work: { ...t.work, checks: [...t.work.checks, { name: 'lint', passed: false, at: AT }] } }]) })} />)
    expect(screen.getByRole('button', { name: /Checks: 2 passed, 1 failed/ }).getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Failed')).toBeTruthy()
  })
  it('older: a review with no short summary says so and shows in full, laid out', () => {
    render(<ReviewPage {...props({ data: sampleData([build('# Build review\n\n**For Ben.** It works.\n\n- One\n- Two')]) })} />)
    expect(screen.getByText('This review has no short summary, so it shows in full.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Build review' })).toBeTruthy()
    expect(screen.getByText('For Ben.').tagName).toBe('STRONG')
  })
})

const briefBody = '# Brief: a made-up change\n\n## Why\nBecause.\n\n## Done when\n- case one\n- case two\n- case three'
const briefTask = () => {
  const t = reviewedTask()
  return { ...t, work: { ...t.work!, documents: [doc('cards', 1, briefBody, 'claude')] } }
}

describe('planner ReviewPage brief ("a brief waiting for approval is called a brief")', () => {
  it('brief subtitle: the subtitle says Brief, not Cards', () => {
    render(<ReviewPage {...props({ data: sampleData([briefTask()]), taskId: 'w', type: 'cards' })} />)
    expect(screen.getByText('Brief, round 1, by Claude')).toBeTruthy()
  })
  it('brief no summary box: a brief does not go through CardsSummaryBox', () => {
    render(<ReviewPage {...props({ data: sampleData([briefTask()]), taskId: 'w', type: 'cards' })} />)
    expect(screen.queryByRole('group', { name: 'Summary of the cards' })).toBeNull()
    expect(screen.queryByText('This document gives no cards in the usual form')).toBeNull()
  })
  it('brief every line has a comment button', () => {
    render(<ReviewPage {...props({ data: sampleData([briefTask()]), taskId: 'w', type: 'cards' })} />)
    const lines = screen.getByRole('group', { name: 'The document, line by line' })
    expect(within(lines).getAllByRole('button', { name: /Comment on line/ }).length).toBeGreaterThan(0)
  })
  it('cards still open on summary box', () => {
    render(<ReviewPage {...props({ data: sampleData([cardsTask()]), taskId: 'c', type: 'cards' })} />)
    expect(screen.getByRole('group', { name: 'Summary of the cards' })).toBeTruthy()
  })
})
