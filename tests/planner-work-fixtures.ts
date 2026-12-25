// Made-up work orders and decisions for the work-order tests ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)").
import type { Task } from '../src/planner/types.ts'
import type { Decision, WorkDocument, WorkOrder, WorkStep } from '../src/planner/workTypes.ts'
import { sampleTask } from './planner-fixtures.ts'
import { fingerprint } from '../src/planner/decisions.ts'

export const AT = '2027-03-05T10:00:00.000Z'

export const step = (role: WorkStep['role'], agent: string, result: WorkStep['result'] = 'passed', extra: Partial<WorkStep> = {}): WorkStep =>
  ({ role, agent, attempts: 1, minutes: 3, result, at: AT, ...extra })

export const doc = (type: WorkDocument['type'], round: number, body: string, by = 'claude'): WorkDocument =>
  ({ type, round, body, submittedAt: AT, by })

export const work = (extra: Partial<WorkOrder> = {}): WorkOrder =>
  ({ roles: {}, steps: [], checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 0 }, documents: [], ...extra })

/** Ben's answer on the document, tied to its text unless another fingerprint is given. */
export const decision = (d: WorkDocument, answer: Decision['answer'], print: string = fingerprint(d.body), extra: Partial<Decision> = {}): Decision =>
  ({ documentType: d.type, round: d.round, answer, fingerprint: print, at: AT, ...extra })

/** The reviewed task once the runner has put its build on the test site: only then does it wait for Ben. */
export function onTestTask(extra: Partial<Task> = {}): Task {
  const t = reviewedTask(extra)
  return { ...t, work: { ...t.work!, checks: [...t.work!.checks, { name: 'on the test site', passed: true, at: AT, output: 'test build 2306: https://github.com/o/r/pull/91' }] } }
}

/** A task built and tested by two agents, with a build review sent in round 1 and no decision yet. */
export function reviewedTask(extra: Partial<Task> = {}): Task {
  return sampleTask('w', 'tasks', {
    title: 'Add the Agents page',
    work: work({
      roles: { build: 'qwen', test: 'claude' },
      steps: [step('build', 'qwen', 'passed', { attempts: 2, minutes: 14 }), step('test', 'claude')],
      checks: [{ name: 'vitest', passed: true, at: AT }],
      cost: { claudeTokens: 1200, geminiTokens: 300, qwenMinutes: 14 },
      documents: [doc('build review', 1, 'Line one\nLine two', 'gemini')],
    }),
    ...extra,
  })
}
