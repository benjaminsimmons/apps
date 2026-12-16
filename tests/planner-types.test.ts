import { describe, expect, it } from 'vitest'
import type { Task } from '../src/planner/types.ts'
import { sampleTask } from './planner-fixtures.ts'

// The type checker is the real test here: a field missing from Task fails to compile.
describe('planner types', () => {
  it('task-fields', () => {
    const t: Task = sampleTask('a', 'tasks', { estimate: 'M', tokenEstimate: 10, tokensActual: 12, importantRank: 2 })
    expect([t.estimate, t.tokenEstimate, t.tokensActual, t.importantRank]).toEqual(['M', 10, 12, 2])
  })
})
