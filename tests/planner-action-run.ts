import { PlannerError } from '../src/planner/lists.ts'
import type { Change } from '../src/planner/usePlanner.ts'
import type { PlannerData } from '../src/planner/types.ts'

/** A `run` that applies each change to `data`, as `usePlanner` does, without saving. `replaced` keeps each call's second argument. */
export function actionRun(start: PlannerData, now: Date) {
  const h = { data: start, replaced: [] as boolean[] }
  let n = 0
  const run = (change: Change, replaceUnreadable?: boolean): boolean => {
    h.replaced.push(replaceUnreadable === true)
    try {
      h.data = change(h.data, now)
      return true
    } catch (e) {
      if (e instanceof PlannerError) return false
      throw e
    }
  }
  return { h, run, newId: () => `id${++n}` }
}
