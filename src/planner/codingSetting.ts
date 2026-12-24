/** The Coding with AI switch in Settings: off unless the person turns it on, or the file already has a work order
 * ("Planner: a setting that turns on coding with AI"). While it is off, Planner hides the Agents page, work orders,
 * Work to approve, Let Qwen edit and Let Gemini edit, Start work and the Gemini branch review. */
import type { PlannerData, Task } from './types.ts'

/** True when coding with AI is on: switched on, or never switched and a task that is not deleted has a work order. */
export function codingOn(data: PlannerData): boolean {
  const on = data.settings.codingWithAi
  return on === true || (on === undefined && data.tasks.some((t) => t.work !== undefined && t.deleted !== true))
}

/** True when the task is development work: no development areas chosen yet, or its list is in one of them
 * ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner"). */
export function isDevTask(data: PlannerData, task: Task): boolean {
  const chosen = data.settings.devAreas
  if (chosen === undefined) return true
  const area = data.lists.find((l) => l.id === task.listId)?.areaId ?? null
  return area !== null && chosen.includes(area)
}

/** Chooses the development areas, with the choice's own change time, always later than its last one. */
export function setDevAreas(data: PlannerData, areaIds: string[], now: Date): PlannerData {
  const was = Date.parse(data.settings.changed?.devAreas ?? '') || 0
  const at = new Date(Math.max(now.getTime(), was + 1)).toISOString()
  return { ...data, settings: { ...data.settings, devAreas: [...new Set(areaIds)], changed: { ...data.settings.changed, devAreas: at } } }
}

/** Turns coding with AI on or off, with the switch's own change time, always later than its last one. */
export function setCoding(data: PlannerData, on: boolean, now: Date): PlannerData {
  const was = Date.parse(data.settings.changed?.codingWithAi ?? '') || 0
  const at = new Date(Math.max(now.getTime(), was + 1)).toISOString()
  return { ...data, settings: { ...data.settings, codingWithAi: on, changed: { ...data.settings.changed, codingWithAi: at } } }
}
