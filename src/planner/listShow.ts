import type { ListShow, PlannerData, PlannerList } from './types.ts'
import { live } from '../shared/records.ts'

/** How the list's page shows its tasks: `grid` only when it was chosen, so a missing or unknown value shows the usual list. */
export function listShow(list: PlannerList): ListShow {
  return list.show === 'grid' ? 'grid' : 'list'
}

/** Saves how a live list shows its tasks, with its change time; `list` is left out. A missing or deleted list returns the same data. */
export function setListShow(data: PlannerData, listId: string, show: ListShow, now: Date): PlannerData {
  if (!live(data.lists).some((l) => l.id === listId)) return data
  const change = (l: PlannerList): PlannerList => {
    const changed: PlannerList = { ...l, show, updatedAt: now.toISOString() }
    if (show !== 'grid') delete changed.show
    return changed
  }
  return { ...data, lists: data.lists.map((l) => (l.id === listId ? change(l) : l)) }
}
