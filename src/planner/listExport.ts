import type { DateString, PlannerData } from './types.ts'
import { live } from '../shared/records.ts'

/** The file name for a list's export: `planner-list-`, the name in lower case with hyphens between its words, and the day. */
export function listFileName(name: string, today: DateString): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return `planner-list-${slug === '' ? 'list' : slug}-${today}.json`
}

/**
 * A Planner backup holding one live list: the list, every live task in it (done ones too) with its notes, steps and
 * field values, the area and focus plans they use, and the custom fields. Restoring it on another device adds the list.
 * A list that is missing or deleted gives null.
 */
export function listExport(data: PlannerData, listId: string): PlannerData | null {
  const list = live(data.lists).find((l) => l.id === listId)
  if (list === undefined) return null
  const tasks = live(data.tasks).filter((t) => t.listId === listId)
  const planIds = new Set(tasks.map((t) => t.focusId))
  const fields = live(data.fields ?? [])
  return {
    version: 1,
    lists: [list],
    tasks,
    areas: live(data.areas).filter((a) => a.id === list.areaId),
    plans: live(data.plans).filter((p) => planIds.has(p.id)),
    ...(fields.length > 0 && { fields }),
    // Plain settings, so restoring the file elsewhere changes none of that person's settings.
    settings: { extras: false },
  }
}
