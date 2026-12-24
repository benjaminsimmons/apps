import { describe, expect, it } from 'vitest'
import { isDevTask, setDevAreas } from '../src/planner/codingSetting.ts'
import { canStart, planTasksToStart, startWork } from '../src/planner/startWork.ts'
import { mergeSettings } from '../src/planner/viewSettings.ts'
import { copyOnly } from '../src/planner/agentCopies.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'

// "Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner".
function mixed(): PlannerData {
  const data = sampleData([sampleTask('code', 'tasks', { focusId: 'p' }), sampleTask('tax', 'shop', { focusId: 'p' })])
  return {
    ...data,
    areas: [{ id: 'apps', name: 'Apps', updatedAt: T0.toISOString() }, { id: 'home', name: 'Home', updatedAt: T0.toISOString() }] as PlannerData['areas'],
    lists: data.lists.map((l) => ({ ...l, areaId: l.id === 'tasks' ? 'apps' : 'home' })),
    plans: [{ id: 'p', name: 'Apps 2026-12-24', goal: '', start: '2026-12-24', end: '2026-12-31', updatedAt: T0.toISOString() }] as PlannerData['plans'],
  }
}
const task = (data: PlannerData, id: string) => data.tasks.find((t) => t.id === id)!

describe('planner devAreas', () => {
  it('unset: until development areas are chosen, every task counts, as before', () => {
    const data = mixed()
    expect(isDevTask(data, task(data, 'tax'))).toBe(true)
    expect(planTasksToStart(data, 'p').map((t) => t.id)).toEqual(['code', 'tax'])
  })
  it('chosen: only tasks in a development area can start, alone or from a Focus plan', () => {
    const data = setDevAreas(mixed(), ['apps'], T1)
    expect(canStart(task(data, 'code'), data)).toBe(true)
    expect(canStart(task(data, 'tax'), data)).toBe(false)
    expect(planTasksToStart(data, 'p').map((t) => t.id)).toEqual(['code'])
    const started = startWork(data, ['code', 'tax'], T1)
    expect(task(started, 'code').work).toBeDefined()
    expect(task(started, 'tax').work).toBeUndefined()
  })
  it('change-time: the choice has its own change time, later than the last, and the later choice wins a merge', () => {
    const first = setDevAreas(mixed(), ['apps'], T1)
    const again = setDevAreas(first, ['apps', 'home'], T0)
    expect(Date.parse(again.settings.changed!.devAreas!)).toBeGreaterThan(Date.parse(first.settings.changed!.devAreas!))
    expect(mergeSettings(first.settings, again.settings).devAreas).toEqual(['apps', 'home'])
    expect(mergeSettings(again.settings, first.settings).devAreas).toEqual(['apps', 'home'])
  })
  it('file: the choice is saved and read back, an older file has none, and an agent copy never holds it', () => {
    const data = setDevAreas(mixed(), ['apps'], T1)
    expect(parseJson(exportJson(data)).settings.devAreas).toEqual(['apps'])
    expect(parseJson(exportJson(mixed())).settings.devAreas).toBeUndefined()
    expect(copyOnly(data).settings.devAreas).toBeUndefined()
  })
})
