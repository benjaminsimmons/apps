/** What Planner itself shows: everything but the development areas, which are App Builder's
 * ("Planner: show development areas only in App Builder"). Nothing is moved or deleted: the file still holds it all. */
import { live } from '../shared/records.ts'
import { codingOn } from './codingSetting.ts'
import type { PlannerData } from './types.ts'

/** The lists that show only in App Builder: those in a development area the person ticked, while Coding with AI and the
 * planning extras are on. None until an area is ticked. */
export function builderListIds(data: PlannerData): Set<string> {
  const { devAreas, extras } = data.settings
  if (devAreas === undefined || !extras || !codingOn(data)) return new Set()
  return new Set(data.lists.filter((l) => l.areaId != null && devAreas.includes(l.areaId)).map((l) => l.id))
}

/** How many of a Focus plan's tasks still to do show only in App Builder. */
export function openInBuilder(data: PlannerData, planId: string): number {
  const hidden = builderListIds(data)
  return live(data.tasks).filter((t) => t.focusId === planId && !t.done && hidden.has(t.listId)).length
}

/** `data` for Planner's menu, day pages, Summary and Focus plans: without those lists, their areas and tasks, and
 * without a Focus plan that holds only such tasks. For showing only, never for saving. */
export function plannerOnly(data: PlannerData): PlannerData {
  const hidden = builderListIds(data)
  if (hidden.size === 0) return data
  const areas = new Set(data.settings.devAreas)
  const inPlans = live(data.tasks).filter((t) => t.focusId !== null)
  const onlyBuilder = (planId: string) => {
    const tasks = inPlans.filter((t) => t.focusId === planId)
    return tasks.length > 0 && tasks.every((t) => hidden.has(t.listId))
  }
  return {
    ...data,
    areas: data.areas.filter((a) => !areas.has(a.id)),
    lists: data.lists.filter((l) => !hidden.has(l.id)),
    tasks: data.tasks.filter((t) => !hidden.has(t.listId)),
    plans: data.plans.filter((p) => !onlyBuilder(p.id)),
  }
}
