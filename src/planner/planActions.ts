import type { DateString } from './types.ts'
import type { Change } from './usePlanner.ts'
import { setAreaArchived, addArea, deleteArea, renameArea, orderAreas, addPlan, deletePlan, finishPlan, reopenPlan, setPlanDates, setPlanDetails } from './focus.ts'
import { setExtras, setMoveButtons, setRepo, stampSettings } from './viewSettings.ts'

export interface PlanActions {
  addArea(name: string): boolean
  deleteArea(areaId: string): boolean
  renameArea(areaId: string, name: string): boolean
  orderAreas(ids: string[]): boolean
  areaArchived(areaId: string, on: boolean): boolean
  addPlan(name: string, goal: string, start: DateString, end: DateString): boolean
  /** Starts a sprint, a plan that shows in App Builder; gives its id, or null when it was not made. */
  addSprint(name: string, goal: string, start: DateString, end: DateString): string | null
  finishPlan(planId: string): boolean
  planDates(planId: string, start: DateString, end: DateString): boolean
  /** Changes the name and goal, and the dates too when given: all of them, or none when one is refused. */
  planDetails(planId: string, name: string, goal: string, start?: DateString, end?: DateString): boolean
  reopenPlan(planId: string): boolean
  /** Deletes a plan for good; its tasks stay in their lists. */
  deletePlan(planId: string): boolean
  extras(on: boolean): boolean
  moveButtons(on: boolean): boolean
  /** Sets the repository for task links; blank text removes it. */
  repo(text: string): boolean
}

/** The actions on areas, Focus plans and settings. Each runs one change and says whether it was made. */
export function planActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): PlanActions {
  return {
    addArea(name) {
      return run((data, now) => addArea(data, name, newId(), now))
    },

    deleteArea(areaId) {
      return run((data, now) => deleteArea(data, areaId, now))
    },

    renameArea(areaId, name) {
      return run((data, now) => renameArea(data, areaId, name, now))
    },

    orderAreas(ids) {
      return run((data, now) => orderAreas(data, ids, now))
    },

    areaArchived(areaId, on) {
      return run((data, now) => setAreaArchived(data, areaId, on, now))
    },

    addPlan(name, goal, start, end) {
      return run((data, now) => addPlan(data, name, goal, start, end, newId(), now))
    },

    addSprint(name, goal, start, end) {
      const id = newId()
      return run((data, now) => addPlan(data, name, goal, start, end, id, now, true)) ? id : null
    },

    finishPlan(planId) {
      return run((data, now) => finishPlan(data, planId, now))
    },

    planDates(planId, start, end) {
      return run((data, now) => setPlanDates(data, planId, start, end, now))
    },

    planDetails(planId, name, goal, start, end) {
      return run((data, now) => {
        const named = setPlanDetails(data, planId, name, goal, now)
        return start === undefined || end === undefined ? named : setPlanDates(named, planId, start, end, now)
      })
    },

    reopenPlan(planId) {
      return run((data, now) => reopenPlan(data, planId, now))
    },

    deletePlan(planId) {
      return run((data, now) => deletePlan(data, planId, now))
    },

    extras(on) {
      return run((data, now) => stampSettings(data, setExtras(data, on), now))
    },

    moveButtons(on) {
      return run((data, now) => stampSettings(data, setMoveButtons(data, on), now))
    },

    repo(text) {
      return run((data, now) => stampSettings(data, setRepo(data, text), now))
    },
  }
}
