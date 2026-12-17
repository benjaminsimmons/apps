import type { LayoutField, PlannerData, TaskLayout } from './types.ts'
import { checkName } from './lists.ts'

/** Every field a layout can show or hide, in the order Task details shows them. `extras` fields show only with the planning extras on. */
export const LAYOUT_FIELDS: { field: LayoutField; label: string; extras: boolean }[] = [
  { field: 'list', label: 'List', extras: false },
  { field: 'due', label: 'Due date', extras: false },
  { field: 'remind', label: 'Reminder', extras: false },
  { field: 'repeat', label: 'Repeat', extras: false },
  { field: 'notes', label: 'Notes', extras: false },
  { field: 'doneWhen', label: 'Done when', extras: false },
  { field: 'priority', label: 'Priority', extras: true },
  { field: 'focus', label: 'Focus plan', extras: true },
  { field: 'size', label: 'Size', extras: true },
  { field: 'tokens', label: 'Tokens', extras: true },
  { field: 'steps', label: 'Steps', extras: false },
]

/** Every field, in that order: what a list with no layout shows. */
export const ALL_FIELDS: LayoutField[] = LAYOUT_FIELDS.map((f) => f.field)

export function layouts(data: PlannerData): TaskLayout[] {
  return data.settings.layouts ?? []
}

export function addLayout(data: PlannerData, name: string, id: string): PlannerData {
  const checked = checkName(name, 'layout', layouts(data).map((l) => l.name))
  return { 
    ...data, 
    settings: { 
      ...data.settings, 
      layouts: [...layouts(data), { id, name: checked, fields: [...ALL_FIELDS] }] 
    } 
  }
}

export function editLayout(data: PlannerData, layoutId: string, changes: { name?: string; fields?: LayoutField[] }): PlannerData {
  const layoutIndex = layouts(data).findIndex((l) => l.id === layoutId)
  if (layoutIndex === -1) return data
  
  const oldLayout = layouts(data)[layoutIndex]
  const newLayout = { ...oldLayout }
  
  if (changes.name !== undefined) {
    const otherNames = layouts(data).filter((_, i) => i !== layoutIndex).map((l) => l.name)
    newLayout.name = checkName(changes.name, 'layout', otherNames)
  }
  
  if (changes.fields !== undefined) {
    const uniqueFields = Array.from(new Set(changes.fields))
    newLayout.fields = ALL_FIELDS.filter((f) => uniqueFields.includes(f))
  }
  
  const newLayouts = [...layouts(data)]
  newLayouts[layoutIndex] = newLayout
  
  return { 
    ...data, 
    settings: { 
      ...data.settings, 
      layouts: newLayouts 
    } 
  }
}

export function deleteLayout(data: PlannerData, layoutId: string, now: Date): PlannerData {
  const layoutIndex = layouts(data).findIndex((l) => l.id === layoutId)
  if (layoutIndex === -1) return data
  
  const newLayouts = [...layouts(data)]
  newLayouts.splice(layoutIndex, 1)
  
  const updatedLists = data.lists.map((list) => {
    if (list.layoutId === layoutId) {
      return { ...list, layoutId: null, updatedAt: now.toISOString() }
    }
    return list
  })
  
  return { 
    ...data, 
    lists: updatedLists,
    settings: { 
      ...data.settings, 
      layouts: newLayouts 
    } 
  }
}

export function setListLayout(data: PlannerData, listId: string, layoutId: string | null, now: Date): PlannerData {
  const list = data.lists.find((l) => l.id === listId)
  if (!list || list.deleted) return data
  
  if (layoutId !== null && !layouts(data).some((l) => l.id === layoutId)) return data
  
  const updatedList = { ...list, layoutId, updatedAt: now.toISOString() }
  
  const lists = data.lists.map((l) => l.id === listId ? updatedList : l)
  
  return { 
    ...data, 
    lists 
  }
}

export function listLayout(data: PlannerData, listId: string): TaskLayout | null {
  const list = data.lists.find((l) => l.id === listId)
  if (!list || list.deleted) return null
  
  const layoutId = list.layoutId
  if (layoutId === undefined || layoutId === null) return null
  
  const layout = layouts(data).find((l) => l.id === layoutId)
  if (!layout) return null
  
  return layout
}

export function shownFields(layout: TaskLayout | null): LayoutField[] {
  return layout?.fields ?? ALL_FIELDS
}
