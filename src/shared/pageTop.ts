import type { Route } from './router.ts'

const SEEN = 'pageSeen'

/** Which page a route shows. What only changes part of a page, such as a task's details or a search, is left out. */
export function pageKey(route: Route): string {
  return [route.app, route.view, route.id ?? ''].join('/')
}

/**
 * Shows a page that has just opened from its top. A page reached again with Back, Forward or a reload has been marked in the
 * browser's history, and is left where the browser puts it: where the person was on it.
 */
export function openAtTop(win: Window): void {
  const state = win.history.state as Record<string, unknown> | null
  if (state?.[SEEN] === true) return
  win.history.replaceState({ ...state, [SEEN]: true }, '')
  if (win.scrollY > 0) win.scrollTo(0, 0)
}
