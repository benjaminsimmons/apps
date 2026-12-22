import { describe, expect, it } from 'vitest'
import { asBuildReview, NO_FINDINGS, readFindings, reviewPrompt, saveReview } from '../src/planner/geminiReview.ts'
import { stage } from '../src/planner/stage.ts'
import { deleteTask } from '../src/planner/tasks.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { decision, reviewedTask, step, work } from './planner-work-fixtures.ts'

const NOW = new Date('2027-03-06T09:00:00.000Z')

describe('planner geminiReview ("Planner: Gemini reviews a task\'s branch diff")', () => {
  it('prompt: Gemini is sent the task, its Done when and notes, and the diff, and asked for findings one per line', () => {
    const p = reviewPrompt(sampleTask('a', 'tasks', { title: 'Add the Agents page', doneWhen: 'the tests pass', notes: 'Use the runner\'s defaults.' }), 'Changes on b against main, 1 file:')
    for (const part of ['Task: Add the Agents page', 'Done when: the tests pass', 'Notes:\nUse the runner\'s defaults.', 'Changes on b against main, 1 file:', 'one finding per line']) expect(p).toContain(part)
    expect(reviewPrompt(sampleTask('a', 'tasks'), 'diff')).not.toContain('Done when')
  })
  it('work-order: on a task with a work order, the findings are the next build review round, by Gemini', () => {
    const d = saveReview(sampleData([reviewedTask()]), 'w', 'ai-dev-planner', '  - AgentsPage.tsx: the cap is never saved.\r\n- Nothing else.  ', NOW)
    const t = d.tasks[0]
    expect(t.work?.documents.at(-1)).toEqual({ type: 'build review', round: 2, body: '- AgentsPage.tsx: the cap is never saved.\n- Nothing else.', submittedAt: NOW.toISOString(), by: 'gemini' })
  })
  it('notes: on a task with no work order, the findings go at the end of its notes under a heading naming the branch', () => {
    const d = saveReview(sampleData([sampleTask('a', 'tasks', { notes: 'Existing notes.' })]), 'a', 'ai-dev-planner', '- Nothing found.', NOW)
    expect(d.tasks[0].notes).toBe('Existing notes.\n\n## Gemini\'s review of ai-dev-planner, 2027-03-06\n\n- Nothing found.')
    expect(d.tasks[0].updatedAt).toBe(NOW.toISOString())
  })
  it('other-stages: at any other stage the findings go in the notes, so the task never moves back or skips its review', () => {
    const built = sampleTask('b', 'tasks', { work: work({ steps: [step('build', 'qwen')] }) })
    const doneTask = reviewedTask({ decisions: [decision(reviewedTask().work!.documents[0], 'approve')] })
    for (const t of [built, doneTask]) {
      const before = stage(t)
      const after = saveReview(sampleData([t]), t.id, 'b', '- Nothing found.', NOW).tasks[0]
      expect([stage(after), after.work?.documents.length, after.notes.endsWith('- Nothing found.'), asBuildReview(t)]).toEqual([before, t.work?.documents.length, true, false])
    }
    expect(asBuildReview(sampleTask('r', 'tasks', { work: work({ steps: [step('build', 'qwen'), step('test', 'gemini')] }) }))).toBe(true)
  })
  it('blank-or-missing: a blank answer is refused, and a missing or deleted task leaves the data as it was', () => {
    expect(() => readFindings(' \n ')).toThrow(NO_FINDINGS)
    const d = sampleData([sampleTask('a', 'tasks')])
    expect(saveReview(d, 'nope', 'b', '- x', NOW)).toBe(d)
    const gone = deleteTask(d, 'a', NOW)
    expect(saveReview(gone, 'a', 'b', '- x', NOW)).toBe(gone)
  })
})
