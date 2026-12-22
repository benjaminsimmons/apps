import { describe, expect, it } from 'vitest'
import { approved, decisionFor, decisionOn, fingerprint, latestRound } from '../src/planner/decisions.ts'
import { stage } from '../src/planner/stage.ts'
import { decision, doc, reviewedTask } from './planner-work-fixtures.ts'

const NOW = new Date('2027-03-06T09:00:00.000Z')
const review = doc('build review', 1, 'Line one\nLine two', 'gemini')

describe('planner decisions', () => {
  it('rounds: the latest round counts, with its latest decision', () => {
    const t = reviewedTask({ decisions: [decision(review, 'send back'), decision(review, 'approve')] })
    expect(latestRound(t, 'build review')?.body).toBe('Line one\nLine two')
    expect(latestRound(t, 'plan')).toBeUndefined()
    expect(decisionOn(t, review)?.answer).toBe('approve')
    expect(approved(t, 'build review')).toBe(true)
    expect(approved(t, 'cards')).toBe(false)
  })
})

describe('planner decisions, tied to the exact text ("Planner: documents in rounds, each approval tied to the exact text")', () => {
  it('fingerprint: the same text gives the same 14 hex digits, and any change gives others', () => {
    expect(fingerprint('Line one\nLine two')).toBe(fingerprint('Line one\nLine two'))
    expect(fingerprint('Line one\nLine two')).toMatch(/^[0-9a-f]{14}$/)
    expect(new Set(['Line one\nLine two', 'Line one\nLine two ', 'line one\nLine two', ''].map(fingerprint)).size).toBe(4)
  })
  it('decision-for: a decision on the round carries the fingerprint of its text, the time, and any comments', () => {
    const c = [{ line: 2, text: 'Line two', comment: 'Shorter' }]
    expect(decisionFor(review, 'send back', NOW, c)).toEqual({ documentType: 'build review', round: 1, answer: 'send back', fingerprint: fingerprint(review.body), at: NOW.toISOString(), comments: c })
    expect('comments' in decisionFor(review, 'approve', NOW, [])).toBe(false)
  })
  it('changed-text: an approval holds only while the round\'s text is the text approved, so changed text needs approving again', () => {
    const task = reviewedTask({ decisions: [decisionFor(review, 'approve', NOW)] })
    expect([approved(task, 'build review'), stage(task)]).toEqual([true, 'approved'])
    const edited = { ...task, work: { ...task.work!, documents: [{ ...review, body: 'Line one\nLine two, changed' }] } }
    expect([approved(edited, 'build review'), stage(edited)]).toEqual([false, 'waiting for Ben'])
    const next = { ...task, work: { ...task.work!, documents: [review, doc('build review', 2, 'Line one\nLine two', 'gemini')] } }
    expect([approved(next, 'build review'), stage(next)]).toEqual([false, 'waiting for Ben'])
  })
  it('earlier-again: approving an earlier document again later makes every later approval need approving again', () => {
    const plan = doc('plan', 1, 'The plan')
    const late = new Date(NOW.getTime() + 60_000)
    const task = reviewedTask({ decisions: [decisionFor(plan, 'approve', NOW), decisionFor(review, 'approve', NOW)] })
    const withPlan = { ...task, work: { ...task.work!, documents: [plan, ...task.work!.documents] } }
    expect([approved(withPlan, 'plan'), approved(withPlan, 'build review')]).toEqual([true, true])
    const again = { ...withPlan, decisions: [...withPlan.decisions!, decisionFor(plan, 'approve', late)] }
    expect([approved(again, 'plan'), approved(again, 'build review'), stage(again)]).toEqual([true, false, 'waiting for Ben'])
    const reapproved = { ...again, decisions: [...again.decisions, decisionFor(review, 'approve', new Date(late.getTime() + 1))] }
    expect(approved(reapproved, 'build review')).toBe(true)
  })
  it('stale-round: an approval given to an earlier round of an earlier document does not undo a later approval ("Planner: an approval counts only for the current round of a document")', () => {
    const plan1 = doc('plan', 1, 'The plan')
    const plan2 = doc('plan', 2, 'The plan, second round')
    const late = new Date(NOW.getTime() + 60_000)
    const task = reviewedTask({ decisions: [decisionFor(plan2, 'approve', NOW), decisionFor(review, 'approve', NOW), decisionFor(plan1, 'approve', late)] })
    const withPlans = { ...task, work: { ...task.work!, documents: [plan1, plan2, ...task.work!.documents] } }
    expect([approved(withPlans, 'plan'), approved(withPlans, 'build review'), stage(withPlans)]).toEqual([true, true, 'approved'])
    const current = { ...withPlans, decisions: [...withPlans.decisions!, decisionFor(plan2, 'approve', new Date(late.getTime() + 1))] }
    expect(approved(current, 'build review')).toBe(false)
  })
})
