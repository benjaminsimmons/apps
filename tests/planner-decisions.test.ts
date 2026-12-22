import { describe, expect, it } from 'vitest'
import { approved, decisionOn, latestRound } from '../src/planner/decisions.ts'
import { decision, doc, reviewedTask } from './planner-work-fixtures.ts'

const review = doc('build review', 1, 'Line one\nLine two', 'gemini')

describe('planner decisions', () => {
  it('rounds: the latest round counts, with its latest decision', () => {
    const t = reviewedTask({ decisions: [decision(review, 'send back', 'x'), decision(review, 'approve', 'x')] })
    expect(latestRound(t, 'build review')?.body).toBe('Line one\nLine two')
    expect(latestRound(t, 'plan')).toBeUndefined()
    expect(decisionOn(t, review)?.answer).toBe('approve')
    expect(approved(t, 'build review')).toBe(true)
    expect(approved(t, 'cards')).toBe(false)
  })
})
