import { useMemo, useState } from 'react'
import { menuActions, type MenuActions } from '../src/menu/actions.ts'
import type { MenuData } from '../src/menu/types.ts'

function actionsOver(start: MenuData, changed: (data: MenuData) => void): MenuActions {
  let latest = start
  let count = 0
  return menuActions((change) => {
    latest = change(latest, new Date())
    changed(latest)
    return true
  }, () => 'new' + String(++count))
}

/** The data and the real actions over it, as MenuApp gives them to a page, without any saving. `onData` sees each change. */
export function usePageData(start: MenuData, onData?: (data: MenuData) => void): { data: MenuData; actions: MenuActions } {
  const [data, setData] = useState(start)
  const actions = useMemo(() => actionsOver(start, (d) => { setData(d); onData?.(d) }), [start, onData])
  return { data, actions }
}
