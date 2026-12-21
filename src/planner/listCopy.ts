import type { PlannerData, PlannerList, Task } from './types.ts'
import { live } from '../shared/records.ts'
import { MAX_NAME } from './lists.ts'

/** The name for a copy of a list: "<name> copy", or "copy 2", "copy 3" and on when taken (ignoring capitals), cut to fit 60 characters. */
export function copyName(name: string, taken: string[]): string {
  const used = new Set(taken.map((t) => t.toLowerCase()))
  for (let n = 1; ; n += 1) {
    const end = n === 1 ? ' copy' : ` copy ${n}`
    const candidate = name.slice(0, MAX_NAME - end.length).trimEnd() + end
    if (!used.has(candidate.toLowerCase())) return candidate
  }
}

/** A copy of a live list, with id `copyId`: the same area, layout and sort, and a fresh copy of each task still to do,
 * in the same order, with its steps unticked. Values of attachment fields are left out, so the copy never shares a task's files.
 * A list that is missing or deleted returns the same data. */
export function duplicateList(data: PlannerData, listId: string, copyId: string, newId: () => string, now: Date): PlannerData {
  const lists = live(data.lists)
  const list = lists.find((l) => l.id === listId)
  if (list === undefined) return data
  const at = now.toISOString()
  const copy: PlannerList = { ...list, id: copyId, name: copyName(list.name, lists.map((l) => l.name)), updatedAt: at }
  delete copy.rank
  const files = new Set((data.fields ?? []).filter((f) => f.type === 'attachment').map((f) => f.id))
  const tasks = live(data.tasks).filter((t) => t.listId === listId && !t.done).map((t): Task => {
    const fresh: Task = {
      ...t, id: newId(), listId: copyId, steps: t.steps.map((s) => ({ ...s, id: newId(), done: false })),
      createdAt: at, updatedAt: at,
    }
    delete fresh.importantRank
    if (t.custom !== undefined) fresh.custom = Object.fromEntries(Object.entries(t.custom).filter(([k]) => !files.has(k)))
    return fresh
  })
  return { ...data, lists: [...data.lists, copy], tasks: [...data.tasks, ...tasks] }
}
