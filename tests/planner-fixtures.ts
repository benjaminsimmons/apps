// Made-up sample data shared by the Planner tests.
import type { PlannerData, Task } from '../src/planner/types.ts'

export const T0 = new Date('2027-03-01T00:00:00.000Z')
export const T1 = new Date('2027-03-02T09:30:00.000Z')

export function sampleTask(id: string, listId: string, extra: Partial<Task> = {}): Task {
  return {
    id, listId, title: `Task ${id}`, done: false, important: false, myDay: null, due: null, remind: null,
    repeat: 'none', notes: '', steps: [], priority: '', focusId: null, createdAt: T0.toISOString(),
    completedAt: null, updatedAt: T0.toISOString(), ...extra,
  }
}

export function sampleData(tasks: Task[] = []): PlannerData {
  return {
    version: 1,
    lists: [
      { id: 'tasks', name: 'Tasks', areaId: null, updatedAt: T0.toISOString() },
      { id: 'shop', name: 'Shopping', areaId: null, updatedAt: T0.toISOString() },
    ],
    tasks, areas: [], plans: [], settings: { extras: false },
  }
}
