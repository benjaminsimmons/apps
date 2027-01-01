import { describe, expect, it } from 'vitest'
import { mainRelease, releaseWaits } from '../src/planner/mainRelease.ts'
import { readAgents } from '../src/planner/agentSettings.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { decision, doc, onTestTask, step, work } from './planner-work-fixtures.ts'

// "Build queue: work orders approved on the test site are queued for release to main, with one approval for the release":
// the same rules as the runner's spec/main_release.py.
const check = (name: string, at = '2027-03-05T10:00:00.000Z') => ({ name, passed: true, at, output: 'x' })
const released = (id: string, ...more: ReturnType<typeof check>[]) => sampleTask(id, 'tasks', { title: 'Task ' + id, done: true, work: work({ checks: [check('released'), ...more] }) })

describe('planner mainRelease', () => {
  it('queue: every released task not yet on main', () => {
    const data = sampleData([released('a'), released('b', check('on main', '2027-03-05T11:00:00.000Z')), sampleTask('c', 'tasks')])
    expect(mainRelease(data)).toEqual({ queued: ['Task a'], held: [], fixing: [], stopped: [], out: [], approved: false })
  })
  it('held: an open build on the test site waiting for review holds the release', () => {
    const release = mainRelease(sampleData([released('a'), onTestTask({ title: 'Task w' })]))
    expect([release.held, release.fixing]).toEqual([['Task w'], []])
  })
  // "Planner: Release to main says when a held build is being fixed, with nothing for you to do"
  it('fixing: a build sent back, or fixed and not yet on the test site again, holds it with nothing to answer', () => {
    const shown = onTestTask({ title: 'Task w' })
    const review = shown.work!.documents.find((d) => d.type === 'build review')!
    const sentBack = { ...shown, decisions: [decision(review, 'send back')] }
    const fixed = { ...sentBack, work: { ...shown.work!, steps: [...shown.work!.steps, step('fix', 'claude', 'passed', { at: '2027-03-06T10:00:00.000Z' })], documents: [...shown.work!.documents, doc('build review', 2, 'Fixed.')] } }
    for (const task of [sentBack, fixed]) {
      const release = mainRelease(sampleData([released('a'), task]))
      expect([release.held, release.fixing]).toEqual([[], ['Task w']])
    }
  })
  it('stopped: a fix with no agent left holds it, and is not called being fixed', () => {
    const shown = onTestTask({ title: 'Task w' })
    const review = shown.work!.documents.find((d) => d.type === 'build review')!
    const task = { ...shown, decisions: [decision(review, 'send back')], work: { ...shown.work!, checks: [...shown.work!.checks, { name: 'stopped', passed: false, at: '2027-03-06T10:00:00.000Z', output: 'x' }] } }
    const release = mainRelease(sampleData([released('a'), task]))
    expect([release.held, release.fixing, release.stopped, releaseWaits(release)]).toEqual([[], [], ['Task w'], false])
  })
  it('out: an unfinished build taken out of the queue holds it, until Start work puts it back', () => {
    const shown = onTestTask({ title: 'Task w' })
    const review = shown.work!.documents.find((d) => d.type === 'build review')!
    const out = { ...shown, decisions: [decision(review, 'send back')], work: { ...shown.work!, queue: { out: true, at: '2027-03-06T10:00:00.000Z' } } }
    const release = mainRelease(sampleData([released('a'), out]))
    expect([release.held, release.fixing, release.stopped, release.out, releaseWaits(release)]).toEqual([[], [], [], ['Task w'], false])
  })
  it('approved: only an approval later than the last release to main counts', () => {
    const data = sampleData([released('a'), released('b', check('on main', '2027-03-05T11:00:00.000Z'))])
    const at = (t: string) => ({ ...data, settings: { ...data.settings, agents: { ...readAgents(undefined), mainReleaseApprovedAt: t } } })
    expect([mainRelease(at('2027-03-05T12:00:00.000Z')).approved, mainRelease(at('2027-03-05T10:30:00.000Z')).approved]).toEqual([true, false])
  })
})
