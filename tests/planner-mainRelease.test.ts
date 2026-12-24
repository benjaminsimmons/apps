import { describe, expect, it } from 'vitest'
import { mainRelease } from '../src/planner/mainRelease.ts'
import { readAgents } from '../src/planner/agentSettings.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { work } from './planner-work-fixtures.ts'

// "Build queue: work orders approved on the test site are queued for release to main, with one approval for the release":
// the same rules as the runner's spec/main_release.py.
const check = (name: string, at = '2027-03-05T10:00:00.000Z') => ({ name, passed: true, at, output: 'x' })
const released = (id: string, ...more: ReturnType<typeof check>[]) => sampleTask(id, 'tasks', { title: 'Task ' + id, done: true, work: work({ checks: [check('released'), ...more] }) })

describe('planner mainRelease', () => {
  it('queue: every released task not yet on main', () => {
    const data = sampleData([released('a'), released('b', check('on main', '2027-03-05T11:00:00.000Z')), sampleTask('c', 'tasks')])
    expect(mainRelease(data)).toEqual({ queued: ['Task a'], held: [], approved: false })
  })
  it('held: an open work order on the test site and not released holds the release', () => {
    const waiting = sampleTask('w', 'tasks', { title: 'Task w', work: work({ checks: [check('on the test site')] }) })
    expect(mainRelease(sampleData([released('a'), waiting])).held).toEqual(['Task w'])
  })
  it('approved: only an approval later than the last release to main counts', () => {
    const data = sampleData([released('a'), released('b', check('on main', '2027-03-05T11:00:00.000Z'))])
    const at = (t: string) => ({ ...data, settings: { ...data.settings, agents: { ...readAgents(undefined), mainReleaseApprovedAt: t } } })
    expect([mainRelease(at('2027-03-05T12:00:00.000Z')).approved, mainRelease(at('2027-03-05T10:30:00.000Z')).approved]).toEqual([true, false])
  })
})
