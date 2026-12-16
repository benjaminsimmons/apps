import { describe, expect, it } from 'vitest'
import { parseSteps, stepsPrompt } from '../src/planner/suggest.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

describe('planner suggest', () => {
  it('prompt', () => {
    const d = sampleData([sampleTask('a', 'tasks', { title: 'Move house' })])
    expect(stepsPrompt(d.tasks[0], d, false)).toBe(
      'Break this task into 3 to 7 short, practical steps.\nReply with one step per line and nothing else.\nTask: Move house\nList: Tasks',
    )
    const full = sampleTask('b', 'shop', {
      title: 'Weekly shop', notes: 'Use the list', doneWhen: 'Fridge full', due: '2027-03-04', priority: 'high', focusId: 'p1', estimate: 'M',
      steps: [{ id: 's1', title: 'Check fridge', done: true }, { id: 's2', title: 'Write list', done: false }],
    })
    const e = sampleData([
      full,
      sampleTask('c', 'shop', { title: 'Buy bags', steps: [{ id: 's3', title: 'Find coupon', done: false }] }),
      sampleTask('d', 'shop', { title: 'Old shop', done: true }),
      sampleTask('f', 'tasks', { title: 'Other list' }),
    ])
    e.plans = [{ id: 'p1', name: 'March', goal: 'Get organised', start: '2027-03-01', end: '2027-03-14', finished: false, updatedAt: '2027-03-01T00:00:00.000Z' }]
    const lines = [
      'Suggest up to 5 more short, practical steps for this task. Do not repeat the steps it already has.',
      'Reply with one step per line and nothing else.',
      'Task: Weekly shop', 'List: Shopping', 'Notes: Use the list', 'Done when: Fridge full', 'Due: 2027-03-04', 'Priority: high',
      'Focus plan: March (goal: Get organised)', 'Size: M', 'Steps it already has:', '- Check fridge (done)', '- Write list',
    ]
    expect(stepsPrompt(full, e, false)).toBe(lines.join('\n'))
    expect(stepsPrompt(full, e, true)).toBe([...lines, 'Other tasks in this list:', '- Buy bags', '  - Find coupon'].join('\n'))
    const alone = sampleData([sampleTask('a', 'tasks', { title: 'Move house' })])
    expect(stepsPrompt(alone.tasks[0], alone, true)).not.toContain('Other tasks')
  })
  it('parse-lines', () => {
    expect(parseSteps('1. Pack bags\n- Book taxi\n\n')).toEqual(['Pack bags', 'Book taxi'])
    expect(parseSteps('2) Call\n• Email\n*   Text\n  plain  ')).toEqual(['Call', 'Email', 'Text', 'plain'])
  })
  it('parse-limits', () => {
    expect(parseSteps(Array.from({ length: 12 }, (_, i) => `step ${i}`).join('\n'))).toHaveLength(10)
    expect(parseSteps('x'.repeat(300))[0]).toHaveLength(200)
    expect(parseSteps('-\n- \n1.')).toEqual([])
  })
})
