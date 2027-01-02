import { describe, expect, it } from 'vitest'
import { notOnTestYet, onTestSite } from '../src/planner/onTestSite.ts'
import type { WorkCheck, WorkStep } from '../src/planner/workTypes.ts'
import { doc, reviewedTask, step } from './planner-work-fixtures.ts'

const check = (at: string, extra: Partial<WorkCheck> = {}): WorkCheck => ({ name: 'on the test site', passed: true, at, output: 'test build 2306: x', ...extra })
const built = (checks: WorkCheck[], more: WorkStep[] = []) => {
  const t = reviewedTask()
  return { ...t, work: { ...t.work!, steps: [...t.work!.steps, ...more], checks: [...t.work!.checks, ...checks] } }
}

describe('planner onTestSite ("Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early")', () => {
  it('on: a passed check at or after the latest passing build', () => {
    expect(onTestSite(built([check('2027-03-05T10:00:00.000Z')]))).toBe(true)
    expect(onTestSite(built([]))).toBe(false)
    expect(onTestSite(built([check('2027-03-05T11:00:00.000Z', { passed: false })]))).toBe(false)
    expect(onTestSite({ ...reviewedTask(), work: undefined })).toBe(false)
  })
  it('fixed: a fix after the check is a new build, so it is not on the test site until it is put there', () => {
    const fix = step('fix', 'claude', 'passed', { at: '2027-03-05T12:00:00Z' })
    expect(onTestSite(built([check('2027-03-05T11:00:00Z')], [fix]))).toBe(false)
    expect(onTestSite(built([check('2027-03-05T11:00:00Z'), check('2027-03-05T12:30:00Z')], [fix]))).toBe(true)
  })
  it('says: a reviewed build says it waits for the runner, or why the last try stopped; nothing once it is there, or before its review', () => {
    expect(notOnTestYet(built([]))).toBe('Not on the test site yet: the runner puts it there on its next pass.')
    expect(notOnTestYet(built([check('2027-03-05T11:00:00Z', { passed: false, output: 'browser tests failed' })])))
      .toBe('Not on the test site yet. The last try stopped: browser tests failed. The runner tries again on each pass.')
    expect(notOnTestYet(built([check('2027-03-05T11:00:00Z')]))).toBeUndefined()
    const out = (t: ReturnType<typeof built>) => ({ ...t, work: { ...t.work, queue: { out: true, at: '2027-03-06T10:00:00Z' } } })
    expect(notOnTestYet(out(built([])))).toBe('Not on the test site yet: it was taken out of the queue. Press Start work to carry on.')
    expect(notOnTestYet(out(built([check('2027-03-05T11:00:00Z', { passed: false, output: 'browser tests failed' })])))).toContain('browser tests failed. It was taken out of the queue')
    const t = reviewedTask()
    expect(notOnTestYet({ ...t, work: { ...t.work!, documents: [doc('cards', 1, 'Card')] } })).toBeUndefined()
  })
})
