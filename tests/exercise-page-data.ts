import { useMemo, useState } from 'react'
import { exerciseActions, type ExerciseActions } from '../src/exercise/actions.ts'
import type { ExerciseData } from '../src/exercise/types.ts'

function actionsOver(start: ExerciseData, changed: (data: ExerciseData) => void): ExerciseActions {
  let latest = start
  let count = 0
  return exerciseActions((change) => {
    latest = change(latest, new Date())
    changed(latest)
    return true
  }, () => 'new' + String(++count))
}

/** The data and the real actions over it, as ExerciseApp gives them to a page, without any saving. `onData` sees each change. */
export function usePageData(start: ExerciseData, onData?: (data: ExerciseData) => void): { data: ExerciseData; actions: ExerciseActions } {
  const [data, setData] = useState(start)
  const actions = useMemo(() => actionsOver(start, (d) => { setData(d); onData?.(d) }), [start, onData])
  return { data, actions }
}
