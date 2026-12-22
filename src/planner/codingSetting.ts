/** The Coding with AI switch in Settings: off unless the person turns it on, or the file already has a work order
 * ("Planner: a setting that turns on coding with AI"). While it is off, Planner hides the Agents page, work orders,
 * Work to approve, Let Qwen edit and Let Gemini edit, Start work and the Gemini branch review. */
import type { PlannerData } from './types.ts'

/** True when coding with AI is on: switched on, or never switched and a task that is not deleted has a work order. */
export function codingOn(data: PlannerData): boolean {
  const on = data.settings.codingWithAi
  return on === true || (on === undefined && data.tasks.some((t) => t.work !== undefined && t.deleted !== true))
}

/** Turns coding with AI on or off, with the switch's own change time, always later than its last one. */
export function setCoding(data: PlannerData, on: boolean, now: Date): PlannerData {
  const was = Date.parse(data.settings.changed?.codingWithAi ?? '') || 0
  const at = new Date(Math.max(now.getTime(), was + 1)).toISOString()
  return { ...data, settings: { ...data.settings, codingWithAi: on, changed: { ...data.settings.changed, codingWithAi: at } } }
}
