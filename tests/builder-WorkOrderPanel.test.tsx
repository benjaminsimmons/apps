// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { WorkOrderPanel } from '../src/builder/WorkOrderPanel.tsx'
import { fingerprint } from '../src/planner/decisions.ts'
import { sampleTask } from './planner-fixtures.ts'
import { AT, decision, doc, onTestTask, reviewedTask, work } from './planner-work-fixtures.ts'

describe('planner WorkOrderPanel', () => {
  afterEach(cleanup)
  it('none: nothing shows for a task with no work order', () => {
    const { container } = render(<WorkOrderPanel task={sampleTask('a', 'tasks')} />)
    expect(container.innerHTML).toBe('')
  })
  it('shows: the stage, each role and its agent, the steps, the checks and the cost', () => {
    render(<WorkOrderPanel task={onTestTask()} />)
    const panel = screen.getByRole('region', { name: 'Work order' })
    expect(within(panel).getByText('Waiting for you')).toBeTruthy()
    expect(within(panel).getByText('Writing the code').nextSibling?.textContent).toBe('Qwen')
    expect(within(panel).getByText('Testing').nextSibling?.textContent).toBe('Claude')
    expect(within(panel).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Writing the code: Qwen, passed, 2 attempts, 14 minutes', 'Testing: Claude, passed, 1 attempt, 3 minutes', 'vitest: passed', expect.stringContaining('on the test site: passed')])
    expect(within(panel).getByText('Claude 1,200 tokens, Gemini 300 tokens, Qwen 14 minutes')).toBeTruthy()
  })
  it('on-test ("Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early"): a reviewed build not there yet says so in place of Waiting for you', () => {
    render(<WorkOrderPanel task={reviewedTask()} />)
    expect(screen.queryByText('Waiting for you')).toBeNull()
    expect(screen.getByText('Going onto the test site')).toBeTruthy()
    expect(screen.getByText('Not on the test site yet: the runner puts it there on its next pass.')).toBeTruthy()
  })
  it('waits ("Build queue: a build or fix never goes to an agent that cannot change files"): a fix that waits for Claude says so under the stage, not as a failed check', () => {
    const t = reviewedTask()
    const why = 'Claude is over its limit for now, so the fix has not started.'
    const review = t.work!.documents.find((d) => d.type === 'build review')!
    const task = { ...t, decisions: [decision(review, 'send back')], work: { ...t.work!, checks: [...t.work!.checks, { name: 'waiting for Claude', passed: false, at: AT, output: why }] } }
    render(<WorkOrderPanel task={task} />)
    expect(screen.getByText(why)).toBeTruthy()
    expect(screen.queryByText('waiting for Claude: failed')).toBeNull()
  })
  it('running low: a role Claude would take next shows Gemini, as the runner will pick it', () => {
    render(<WorkOrderPanel task={reviewedTask()} claudeLow />)
    const panel = screen.getByRole('region', { name: 'Work order' })
    expect(within(panel).getByText('Testing').nextSibling?.textContent).toBe('Gemini, while Claude is running low')
    expect(within(panel).getByText('Writing the code').nextSibling?.textContent).toBe('Qwen')
  })
  it('empty: a new work order says the defaults apply and nothing has run', () => {
    render(<WorkOrderPanel task={sampleTask('a', 'tasks', { work: work() })} />)
    expect(screen.getByText('The Agents page defaults.')).toBeTruthy()
    expect(screen.getByText('No steps yet.')).toBeTruthy()
    expect(screen.getByText('No checks yet.')).toBeTruthy()
  })
  it('cards: the latest cards, by any agent, open on the review page, where they can be approved or sent back', () => {
    render(<WorkOrderPanel task={sampleTask('a', 'tasks', { work: work({ documents: [doc('cards', 1, 'One card', 'claude'), doc('cards', 2, 'Two cards', 'claude')] }) })} />)
    const link = screen.getByRole('link', { name: 'Review the cards, round 2: approve or send back' })
    expect(link.getAttribute('href')).toBe('#/builder/review/a?doc=cards')
  })
  it('brief: a brief link says brief, not cards', () => {
    const brief = '# Brief: a made-up change\n\n## Why\nBecause.\n\n## Done when\n- case one\n- case two'
    render(<WorkOrderPanel task={sampleTask('a', 'tasks', { work: work({ documents: [doc('cards', 2, brief, 'qwen')] }) })} />)
    const link = screen.getByRole('link', { name: 'Review the brief, round 2: approve or send back' })
    expect(link.getAttribute('href')).toBe('#/builder/review/a?doc=cards')
  })
  it('no cards: no link when the work order has no cards yet', () => {
    render(<WorkOrderPanel task={reviewedTask()} />)
    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('WorkOrderPanel: documents of finished work ("Planner: keep finished work orders\' documents outside the main Planner file")', () => {
  it('moved documents: each opens from the panel with the answer given, in place of the cards line', () => {
    const t = reviewedTask()
    const moved = { ...t.work!.documents[0], body: '', moved: { fingerprint: fingerprint('Line one\nLine two'), name: 'Build review', taskId: 'w' } }
    const cards = { ...moved, type: 'cards' as const, moved: { fingerprint: 'x', name: 'Brief', taskId: 'w' } }
    render(<WorkOrderPanel task={{ ...t, done: true, work: { ...t.work!, documents: [cards, moved] }, decisions: [decision(t.work!.documents[0], 'approve')] }} />)
    expect(screen.getAllByRole('link').map((l) => l.textContent)).toEqual(['Brief, round 1', 'Build review, round 1'])
    expect(screen.getByText(/you approved it/)).toBeTruthy()
    expect(screen.queryByText(/approve or send back/)).toBeNull()
  })
  it('opened again: until the text is back, the panel says the agents wait for it', () => {
    const t = reviewedTask()
    render(<WorkOrderPanel task={{ ...t, work: { ...t.work!, documents: [{ ...t.work!.documents[0], body: '', moved: { fingerprint: 'x', name: 'Build review', taskId: 'w' } }] } }} />)
    expect(screen.getByText(/not back in your file yet, so the agents wait/)).toBeTruthy()
  })
})
