import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { stage } from '../src/planner/stage.ts'
import type { Task } from '../src/planner/types.ts'

// The same cases spec/test_work_order.py runs through the runner's stage, so Planner and the build queue agree on every one.
const { cases } = JSON.parse(readFileSync('spec/fixtures/stage-cases.json', 'utf8')) as { cases: { name: string, task: Task, stage: string }[] }

describe('Planner\'s stage matches the build queue\'s on the shared cases', () => {
  it.each(cases)('$name', ({ task, stage: expected }) => {
    expect(stage(task)).toBe(expected)
  })
})
