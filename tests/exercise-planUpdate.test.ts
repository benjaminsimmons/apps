import { describe, expect, it } from 'vitest'
import { PLAN_PART, READY_REQUESTS, UPDATE_ASK, addRequest, readUpdate, updatePrompt } from '../src/exercise/planUpdate.ts'
import { exerciseContext } from '../src/exercise/aiContext.ts'
import { buildPrompt } from '../src/shared/aiPrompt.ts'
import { sampleData, samplePlan, walkingPlan } from './exercise-fixtures.ts'

const URL = 'https://example.test/apps/schemas/exercise.schema.json'
const data = sampleData()
const plan = samplePlan()

describe('planUpdate', () => {
  it('ready-requests', () => {
    expect(READY_REQUESTS.map((r) => r.label)).toEqual(['Recovery week', 'Swap around an injury or missing equipment',
      'Fit each session into 30 minutes', 'Next week from my logs', 'Add a warm-up and cool-down'])
    expect(READY_REQUESTS[0].text).toBe('Make this a recovery week: ease the sets and targets off by about 30%, keeping the same exercises on the same days.')
    expect(READY_REQUESTS[1].text.endsWith(':')).toBe(true)
    expect(READY_REQUESTS[2].text).toContain('30 minutes')
    expect(READY_REQUESTS[3].text).toContain('my logs')
    expect(READY_REQUESTS[4].text).toContain('warm-up')
  })

  it('add-request', () => {
    expect(addRequest('', 'Ease off.')).toBe('Ease off.')
    expect(addRequest('  \n', 'Ease off.')).toBe('Ease off.')
    expect(addRequest('My left knee is sore.\n', 'Ease off.')).toBe('My left knee is sore.\nEase off.')
  })

  it('prompt', () => {
    const today = '2027-01-30'
    const sent = updatePrompt(data, plan, '  Fewer days  ', URL, today)
    expect(sent).toBe(buildPrompt({
      appName: 'Exercise planner', task: 'change-data', request: 'Fewer days\n' + UPDATE_ASK, schemaUrl: URL,
      context: [{ label: PLAN_PART, text: JSON.stringify(plan) }, ...exerciseContext(data, today).filter((p) => p.label !== 'My plans')],
    }))
    expect(sent).toContain('--- The plan to change ---\n' + JSON.stringify(plan))
    expect(sent).toContain('--- My exercises ---')
    expect(sent).not.toContain('--- My plans ---')
    expect(sent).not.toContain('"name":"Walking"')
    expect(sent).toContain('"id":"l3"')
    expect(sent).not.toContain('"id":"l1"')
    expect(updatePrompt(data, plan, ' ', URL, today)).toContain('What I asked for:\n' + UPDATE_ASK + '\n')
  })

  it('read-find', () => {
    expect(readUpdate('Sorry, I cannot help with that.', data, plan)).toBeNull()
    expect(readUpdate('{"plans": [', data, plan)).toBeNull()
    expect(readUpdate('{ not a plan }', data, plan)).toBeNull()
  })

  it('read-plan', () => {
    const reply = 'Here is the change:\n```json\n' + JSON.stringify({ plans: [
      walkingPlan(),
      { ...plan, items: [{ id: 'x1', day: 'tue', exerciseId: 'squat', sets: 2, target: { reps: 8 } }] },
    ] }) + '\n```'
    expect(readUpdate(reply, data, plan)).toEqual({ items: [{ day: 'tue', exerciseId: 'squat', sets: 2, target: { reps: 8 } }], skipped: 0 })
    const one = JSON.stringify({ plans: [{ id: 'renamed', name: 'Easier', items: [{ day: 'wed', exerciseId: 'pushup', sets: 1, target: { reps: 5 } }] }] })
    expect(readUpdate(one, data, plan)?.items).toEqual([{ day: 'wed', exerciseId: 'pushup', sets: 1, target: { reps: 5 } }])
    const two = JSON.stringify({ plans: [{ id: 'a', items: [] }, { id: 'b', items: [] }] })
    expect(readUpdate(two, data, plan)).toBeNull()
    expect(readUpdate(JSON.stringify({ name: 'No items' }), data, plan)).toBeNull()
  })

  it('read-items', () => {
    const bare = JSON.stringify({ name: 'Easier', items: [
      { day: 'mon', exercise: 'pushup', sets: 1, target: { reps: 5 } },
      { day: 'mon', exercise: 'rowing', sets: 2 },
    ] })
    expect(readUpdate(bare, data, plan)).toEqual({ items: [{ day: 'mon', exerciseId: 'pushup', sets: 1, target: { reps: 5 } }], skipped: 1 })
    expect(readUpdate(JSON.stringify({ items: [{ day: 'someday', exercise: 'squat', sets: 2 }] }), data, plan)).toBeNull()
  })
})
