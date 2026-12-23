/** Where completed tasks are hidden on this device, and which tasks are left to show
 * ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"). */
import type { Task } from './types.ts'

/** The browser storage item that keeps the places whose completed tasks are hidden. */
export const HIDE_DONE_ITEM = 'planner-hide-done'

/** The place name of the search page. */
export const SEARCH_PLACE = 'search'

/** The place name of one list's page. */
export function listPlace(listId: string): string {
  return `list:${listId}`
}

/** The places kept in this browser; anything unreadable hides nothing. */
export function readHideDone(text: string | null): string[] {
  if (text === null) return []
  let value: unknown
  try { value = JSON.parse(text) } catch { return [] }
  if (!Array.isArray(value)) return []
  const places: string[] = []
  for (const item of value) if (typeof item === 'string' && !places.includes(item)) places.push(item)
  return places
}

/** The places after hiding or showing one place's completed tasks; the array given is not changed. */
export function setHideDone(places: string[], place: string, hide: boolean): string[] {
  if (hide) return places.includes(place) ? [...places] : [...places, place]
  return places.filter((p) => p !== place)
}

/** The tasks to show: only those still to do while `hide` is true, otherwise every task, in the order given. */
export function withoutDone(tasks: Task[], hide: boolean): Task[] {
  return hide ? tasks.filter((t) => !t.done) : [...tasks]
}
