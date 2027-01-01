/** What Planner itself shows: everything but the development areas and the sprints, which are App Builder's ("Planner:
 * show development areas only in App Builder", "App Builder: one Sprints page and menu box, with only Focus plans left
 * in Planner"). Nothing is moved or deleted: the file still holds it all. */
import { live, touch } from '../shared/records.ts'
import { liveAreas } from './areaOrder.ts'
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
  return extras ? liveAreas(data).find((a) => a.archived !== true && devAreas?.includes(a.id) === true)?.id ?? null : null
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

/** `after`, where a plan that was a sprint only because of its tasks is marked as one when its last development task is
 * taken out of it or deleted, so it does not slip into Planner's Focus plans. Moving the task to another list, or ticking
 * other areas, marks nothing. For changes made in App Builder. */
export function keepSprints(before: PlannerData, after: PlannerData, now: Date): PlannerData {
  if (before.tasks === after.tasks) return after
  const still = sprintIds(after)
  const lost = [...sprintIds(before)].filter((id) => !still.has(id))
  if (lost.length === 0) return after
  const dev = builderListIds(after)
  const was = new Map(before.tasks.map((t) => [t.id, t]))
  const left = new Set(after.tasks.filter((t) => dev.has(t.listId) && was.get(t.id)?.listId === t.listId
    && ((t.deleted === true && was.get(t.id)?.deleted !== true) || was.get(t.id)?.focusId !== t.focusId)).map((t) => was.get(t.id)?.focusId))
  if (!lost.some((id) => left.has(id))) return after
  return { ...after, plans: after.plans.map((p) => (lost.includes(p.id) && left.has(p.id) ? touch({ ...p, sprint: true }, now) : p)) }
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
