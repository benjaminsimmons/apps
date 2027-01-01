/** App Builder's sprints: which are open or finished, which one is current, and the addresses of their page. */
import { useSyncExternalStore } from 'react'
import { live } from '../shared/records.ts'
import { routeHash } from '../shared/router.ts'
import { openPlans } from '../planner/planViews.ts'
import { sprintIds } from '../planner/plannerOnly.ts'
import type { FocusPlan, PlannerData } from '../planner/types.ts'

/** The Sprints page's tabs. */
export type SprintTab = 'choose' | 'progress' | 'review'

/** The sprints not finished, earliest start first. */
export function openSprints(data: PlannerData): FocusPlan[] {
  const ids = sprintIds(data)
  return openPlans(data).filter((p) => ids.has(p.id))
}

/** The finished sprints, latest end first. */
export function finishedSprints(data: PlannerData): FocusPlan[] {
  const ids = sprintIds(data)
  return live(data.plans).filter((p) => p.finished && ids.has(p.id)).sort((a, b) => b.end.localeCompare(a.end))
}

/** The sprint last looked at on this device while it is open; otherwise the open one with the latest start; null for none. */
export function currentSprint(data: PlannerData, lastId: string | null): FocusPlan | null {
  const open = openSprints(data)
  return open.find((p) => p.id === lastId) ?? open.reduce<FocusPlan | null>((latest, p) => (latest === null || p.start > latest.start ? p : latest), null)
}

export function sprintHash(id: string | null, tab?: SprintTab): string {
  return routeHash({ app: 'builder', view: 'sprints', id, params: tab === undefined ? undefined : { tab } })
}

/** Where this device keeps the sprint last looked at: a choice for this device only, never in the file. */
export const LAST_SPRINT_SLOT = 'planner-sprint-pick-plan'
const CHANGED = 'builder-current-sprint'

/** Remembers the sprint the page shows, and tells the menu's box. */
export function rememberSprint(id: string): void {
  if (localStorage.getItem(LAST_SPRINT_SLOT) === id) return
  localStorage.setItem(LAST_SPRINT_SLOT, id)
  window.dispatchEvent(new Event(CHANGED))
}

const follow = (changed: () => void) => {
  window.addEventListener(CHANGED, changed)
  return () => { window.removeEventListener(CHANGED, changed) }
}

/** The id of the sprint last looked at on this device, kept up to date as it changes. */
export function useLastSprintId(): string | null {
  return useSyncExternalStore(follow, () => localStorage.getItem(LAST_SPRINT_SLOT))
}
