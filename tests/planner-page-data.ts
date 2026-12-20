import { useMemo, useState } from 'react'
import { plannerActions, type Actions } from '../src/planner/actions.ts'
import type { PlannerData } from '../src/planner/types.ts'

function actionsOver(start: PlannerData, changed: (data: PlannerData) => void): Actions {
  let latest = start
  let count = 0
  return plannerActions((change) => {
    latest = change(latest, new Date())
    changed(latest)
    return true
  }, () => 'new' + String(++count))
}

/** The data and the real actions over it, as PlannerApp gives them to a page, without any saving. `onData` sees each change. */
export function usePageData(start: PlannerData, onData?: (data: PlannerData) => void): { data: PlannerData; actions: Actions } {
  const [data, setData] = useState(start)
  const actions = useMemo(() => actionsOver(start, (d) => { setData(d); onData?.(d) }), [start, onData])
  return { data, actions }
}
