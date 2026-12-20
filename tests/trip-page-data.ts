import { useMemo, useState } from 'react'
import { tripActions, type TripActions } from '../src/trip/actions.ts'
import type { TripData } from '../src/trip/types.ts'

function actionsOver(start: TripData, changed: (data: TripData) => void): TripActions {
  let latest = start
  let count = 0
  return tripActions((change) => {
    latest = change(latest, new Date())
    changed(latest)
    return true
  }, () => 'new' + String(++count))
}

/** The data and the real actions over it, as TripApp gives them to a page, without any saving. `onData` sees each change. */
export function usePageData(start: TripData, onData?: (data: TripData) => void): { data: TripData; actions: TripActions } {
  const [data, setData] = useState(start)
  const actions = useMemo(() => actionsOver(start, (d) => { setData(d); onData?.(d) }), [start, onData])
  return { data, actions }
}
