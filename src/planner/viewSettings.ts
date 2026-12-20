import type { PlannerData } from './types.ts'

export function setExtras(data: PlannerData, on: boolean): PlannerData {
  return {
    ...data,
    settings: {
      ...data.settings,
      extras: on,
    },
  }
}

export function setMoveButtons(data: PlannerData, on: boolean): PlannerData {
  return {
    ...data,
    settings: {
      ...data.settings,
      moveButtons: on,
    },
  }
}
