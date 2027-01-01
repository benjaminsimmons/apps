/** What Planner itself shows: everything but the development areas and the sprints, which are App Builder's ("Planner:
 * show development areas only in App Builder", "App Builder: one Sprints page and menu box, with only Focus plans left
 * in Planner"). Nothing is moved or deleted: the file still holds it all. */
import { live } from '../shared/records.ts'
import { codingOn } from './codingSetting.ts'
import type { FocusPlan, PlannerData } from './types.ts'

/** The lists that show only in App Builder: those in a development area the person ticked, while Coding with AI and the
 * planning extras are on. None until an area is ticked. */
export function builderListIds(data: PlannerData): Set<string> {
  const { devAreas, extras } = data.settings
  if (devAreas === undefined || !extras || !codingOn(data)) return new Set()
  return new Set(data.lists.filter((l) => l.areaId != null && devAreas.includes(l.areaId)).map((l) => l.id))
}

/** The area a list made in App Builder's menu goes in, so it shows there: the first development area ticked; null when its
 * menu shows every list. */
export function newListArea(data: PlannerData): string | null {
  const { devAreas, extras } = data.settings
  return extras ? live(data.areas).find((a) => a.archived !== true && devAreas?.includes(a.id) === true)?.id ?? null : null
}

/** The plans that are sprints, which App Builder shows and Planner does not: those started there, and any with a task
 * from a development area, in it now or carried over when it finished. */
export function sprintIds(data: PlannerData): Set<string> {
  const dev = builderListIds(data)
  const devTasks = live(data.tasks).filter((t) => dev.has(t.listId))
  const inPlans = new Set(devTasks.map((t) => t.focusId))
  const taskIds = new Set(devTasks.map((t) => t.id))
  const carries = (p: FocusPlan) => Array.isArray(p.carried) && p.carried.some((id) => taskIds.has(id))
  return new Set(live(data.plans).filter((p) => p.sprint === true || inPlans.has(p.id) || carries(p)).map((p) => p.id))
}

/** The plans an app offers for a task: sprints in App Builder and Focus plans in Planner, with the one the task is in. */
export function plansFor(data: PlannerData, app: string, focusId: string | null = null): FocusPlan[] {
  const sprints = sprintIds(data)
  return data.plans.filter((p) => p.id === focusId || sprints.has(p.id) === (app === 'builder'))
}

/** `data` for Planner's menu, day pages, Summary and Focus plans: without those lists, their areas and tasks, and
 * without the sprints. For showing only, never for saving. */
export function plannerOnly(data: PlannerData): PlannerData {
  const hidden = builderListIds(data)
  const sprints = sprintIds(data)
  if (hidden.size === 0 && sprints.size === 0) return data
  const areas = new Set(hidden.size === 0 ? [] : data.settings.devAreas)
  return {
    ...data,
    areas: data.areas.filter((a) => !areas.has(a.id)),
    lists: data.lists.filter((l) => !hidden.has(l.id)),
    tasks: data.tasks.filter((t) => !hidden.has(t.listId)),
    plans: data.plans.filter((p) => !sprints.has(p.id)),
  }
}
