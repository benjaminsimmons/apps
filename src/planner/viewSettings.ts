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

/** `next` with the time its settings changed, always later than the change before, even one from a device with a fast clock. The same `next` when its settings did not change. */
export function stampSettings(data: PlannerData, next: PlannerData, now: Date): PlannerData {
  if (next.settings === data.settings) return next
  const before = data.settings.updatedAt
  const time = before === undefined ? now.getTime() : Math.max(now.getTime(), Date.parse(before) + 1)
  return { ...next, settings: { ...next.settings, updatedAt: new Date(time).toISOString() } }
}
