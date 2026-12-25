import { describe, expect, it } from 'vitest'
import { documentChoices, lineComments, reviewDocument } from '../src/planner/reviewDocument.ts'
import { deleteTask } from '../src/planner/tasks.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { decision, doc, reviewedTask, work } from './planner-work-fixtures.ts'

const body = 'Plan the page.\nChoice: Where does the switch go? Default: at the top\nChoice: Colour of the badge\nShip it.'

describe('planner review page document ("Planner: a review page with a comment on each line")', () => {
  it('which: a named type gives its latest round; none gives the one waiting for Ben, else the latest sent; nothing to review is null', () => {
    const t = reviewedTask()
    const plan = doc('plan', 1, 'The plan')
    const withPlan = { ...t, work: { ...t.work!, documents: [plan, ...t.work!.documents] } }
    const d = sampleData([withPlan])
    expect(reviewDocument(d, 'w', 'plan')?.doc).toEqual(plan)
    expect(reviewDocument(d, 'w')?.doc.type).toBe('build review')
    expect(reviewDocument(d, 'w', 'nonsense')?.doc.type).toBe('build review')
    const answered = sampleData([{ ...withPlan, decisions: [decision(t.work!.documents[0], 'approve')] }])
    expect(reviewDocument(answered, 'w')?.doc.type).toBe('build review')
    expect(reviewDocument(d, 'w', 'result')).toBeNull()
    expect(reviewDocument(sampleData([sampleTask('a', 'tasks', { work: work() })]), 'a')).toBeNull()
    expect(reviewDocument(deleteTask(d, 'w', new Date()), 'w')).toBeNull()
  })
  it('choices: each line starting Choice: is a choice, with the default after Default:, or none', () => {
    expect(documentChoices(body)).toEqual([
      { line: 2, question: 'Where does the switch go?', answer: 'at the top' },
      { line: 3, question: 'Colour of the badge', answer: '' },
    ])
  })
  it('comments: comments by line become the decision\'s comments, in line order, with the line\'s text, blank ones left out', () => {
    expect(lineComments(body, { 4: ' Not yet ', 1: 'Shorter', 2: '  ', 9: 'No such line' })).toEqual([
      { line: 1, text: 'Plan the page.', comment: 'Shorter' },
      { line: 4, text: 'Ship it.', comment: 'Not yet' },
    ])
  })
  it('other ("Planner: build reviews open as a short, structured page"): what is said about the whole document comes last, as line 0', () => {
    expect(lineComments(body, { 1: 'Shorter' }, ' Bigger buttons ')).toEqual([{ line: 1, text: 'Plan the page.', comment: 'Shorter' }, { line: 0, text: '', comment: 'Bigger buttons' }])
    expect(lineComments(body, {}, '  ')).toEqual([])
  })
})
