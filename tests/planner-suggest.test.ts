import { describe, expect, it } from 'vitest'
import { parseSteps, stepsPrompt } from '../src/planner/suggest.ts'
import { sampleTask } from './planner-fixtures.ts'

describe('planner suggest', () => {
  it('prompt', () => {
    expect(stepsPrompt(sampleTask('a', 'tasks', { title: 'Move house' }))).toBe(
      'Break this task into 3 to 7 short, practical steps.\nReply with one step per line and nothing else.\nTask: Move house',
    )
    expect(stepsPrompt(sampleTask('a', 'tasks', { title: 'Move house', notes: 'In May' }))).toContain('\nTask: Move house\nNotes: In May')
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
