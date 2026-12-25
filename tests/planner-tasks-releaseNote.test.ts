import { describe, expect, it } from 'vitest'
import { addTask, editTask, MAX_RELEASE_NOTE } from '../src/planner/tasks.ts'
import { T1, sampleData, sampleTask } from './planner-fixtures.ts'

describe('planner tasks: release note', () => {
  it('release-note ("Planner: a sprint review page for a Focus plan"): trimmed, at most 500 characters, kept when left out, and removed when blank', () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    const saved = editTask(d, 'a', { releaseNote: '  The shed has shelves now.  ' }, T1)
    expect(saved.tasks[0].releaseNote).toBe('The shed has shelves now.')
    expect(editTask(saved, 'a', { title: 'Sort shed' }, T1).tasks[0].releaseNote).toBe('The shed has shelves now.')
    expect('releaseNote' in editTask(saved, 'a', { releaseNote: '   ' }, T1).tasks[0]).toBe(false)
    expect(MAX_RELEASE_NOTE).toBe(500)
    expect(editTask(d, 'a', { releaseNote: 'x'.repeat(500) }, T1).tasks[0].releaseNote).toHaveLength(500)
    expect(() => editTask(d, 'a', { releaseNote: 'x'.repeat(501) }, T1)).toThrow('Keep "Release note" under 500 characters.')
    expect(addTask(d, 'tasks', 'Paint fence', 'n', T1, { releaseNote: ' Fence painted. ' }).tasks[1].releaseNote).toBe('Fence painted.')
  })
})
