import type { FocusPlan, PlannerData, Task } from './types.ts'
import { live } from '../shared/records.ts'

export interface ReviewItem {
  task: Task
  /** The name of the task's live list; '' when the list is gone. */
  listName: string
  /** The task's release note, trimmed; '' when it has none. */
  note: string
}

export interface SprintReview {
  plan: FocusPlan
  /** The plan's done tasks, earliest completed first. */
  done: ReviewItem[]
  /** A finished plan: the tasks it carried over. A plan not finished: its tasks not done yet. */
  left: ReviewItem[]
  /** False only for a finished plan with no record of what it carried over (finished before Planner kept one). */
  recorded: boolean
}

function item(data: PlannerData, task: Task): ReviewItem {
  const list = live(data.lists).find((l) => l.id === task.listId)
  return { task, listName: list?.name ?? '', note: typeof task.releaseNote === 'string' ? task.releaseNote.trim() : '' }
}

function byCompleted(a: Task, b: Task): number {
  if (a.completedAt === b.completedAt) return 0
  if (a.completedAt === null) return 1
  if (b.completedAt === null) return -1
  return a.completedAt < b.completedAt ? -1 : 1
}

/** What a Focus plan's sprint review shows; null for a missing or deleted plan. */
export function sprintReview(data: PlannerData, planId: string): SprintReview | null {
  const plan = live(data.plans).find((p) => p.id === planId)
  if (!plan) return null
  const tasks = live(data.tasks).filter((t) => t.focusId === plan.id)
  const doneTasks = [...tasks.filter((t) => t.done)].sort(byCompleted)
  const done = doneTasks.map((t) => item(data, t))
  if (!plan.finished) {
    return { plan, done, left: tasks.filter((t) => !t.done).map((t) => item(data, t)), recorded: true }
  }
  const carried: unknown = plan.carried
  if (!Array.isArray(carried)) return { plan, done, left: [], recorded: false }
  const seen = new Set<string>()
  const left: ReviewItem[] = []
  for (const id of carried) {
    if (typeof id !== 'string' || seen.has(id)) continue
    const task = live(data.tasks).find((t) => t.id === id)
    if (!task || doneTasks.includes(task)) continue
    seen.add(id)
    left.push(item(data, task))
  }
  return { plan, done, left, recorded: true }
}
