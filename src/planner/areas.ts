import type { PlannerData } from './types.ts'
import { checkName } from './lists.ts'
import { live } from '../shared/records.ts'

export function setAreaArchived(data: PlannerData, areaId: string, on: boolean, now: Date): PlannerData {
  const areaIndex = data.areas.findIndex(a => a.id === areaId)
  if (areaIndex === -1) return data

  const updatedAreas = [...data.areas]
  if (on) {
    updatedAreas[areaIndex] = {
      ...updatedAreas[areaIndex],
      archived: true,
      updatedAt: now.toISOString(),
    }
  } else {
    // Remove the archived key
    const area = { ...updatedAreas[areaIndex] }
    delete area.archived
    area.updatedAt = now.toISOString()
    updatedAreas[areaIndex] = area
  }

  return {
    ...data,
    areas: updatedAreas,
  }
}

export function addArea(data: PlannerData, name: string, id: string, now: Date): PlannerData {
  const areaNames = live(data.areas).map(area => area.name)
  const checkedName = checkName(name, 'area', areaNames)

  const newArea = {
    id,
    name: checkedName,
    updatedAt: now.toISOString(),
  }

  return {
    ...data,
    areas: [...data.areas, newArea],
  }
}

export function deleteArea(data: PlannerData, areaId: string, now: Date): PlannerData {
  const areaIndex = data.areas.findIndex(a => a.id === areaId)
  if (areaIndex === -1) return data

  const updatedAreas = [...data.areas]
  updatedAreas[areaIndex] = {
    ...updatedAreas[areaIndex],
    deleted: true,
    updatedAt: now.toISOString(),
  }

  const updatedLists = data.lists.map(list => {
    if (list.areaId === areaId) {
      return {
        ...list,
        areaId: null,
        updatedAt: now.toISOString(),
      }
    }
    return list
  })

  return {
    ...data,
    areas: updatedAreas,
    lists: updatedLists,
  }
}

export function renameArea(data: PlannerData, areaId: string, name: string, now: Date): PlannerData {
  const area = data.areas.find(a => a.id === areaId)
  if (!area || area.deleted) return data

  const otherAreas = live(data.areas).filter(a => a.id !== areaId)
  const areaNames = otherAreas.map(a => a.name)
  const checkedName = checkName(name, 'area', areaNames)

  const updatedArea = {
    ...area,
    name: checkedName,
    updatedAt: now.toISOString(),
  }

  const areas = data.areas.map(a => a.id === areaId ? updatedArea : a)

  return {
    ...data,
    areas,
  }
}
