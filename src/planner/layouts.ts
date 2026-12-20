import type { CustomField, LayoutField, PlannerData, TaskLayout } from './types.ts'
import { checkName } from './lists.ts'
import { ALL_FIELDS, LAYOUT_FIELDS } from './builtInFields.ts'
import { customKey, liveFields } from './customFields.ts'

export { ALL_FIELDS, LAYOUT_FIELDS }

/** Every field a layout can show or hide: the built-in ones, then the custom ones. */
export function layoutFields(fields: CustomField[]): typeof LAYOUT_FIELDS {
  return [...LAYOUT_FIELDS, ...fields.map((f) => ({ field: customKey(f.id), label: f.name, extras: false }))]
}

export function layouts(data: PlannerData): TaskLayout[] {
  return data.settings.layouts ?? []
}

export function addLayout(data: PlannerData, name: string, id: string): PlannerData {
  const checked = checkName(name, 'layout', layouts(data).map((l) => l.name))
  return { 
    ...data, 
    settings: { 
      ...data.settings, 
      layouts: [...layouts(data), { id, name: checked, fields: shownFields(null, liveFields(data)) }] 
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
    // Fields the layout already had that cannot show now, such as a deleted one, go last, so they are kept.
    const order = shownFields(null, liveFields(data))
    newLayout.fields = [...order.filter((f) => uniqueFields.includes(f)), ...uniqueFields.filter((f) => !order.includes(f) && oldLayout.fields.includes(f))]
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

/** The fields a layout shows; with none, every built-in field and then every custom one. */
export function shownFields(layout: TaskLayout | null, fields: CustomField[] = []): LayoutField[] {
  return layout?.fields ?? layoutFields(fields).map((f) => f.field)
}
