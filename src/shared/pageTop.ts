import type { Route } from './router.ts'

/** The part of the browser's Navigation API used here. Older browsers do not have it. */
interface Entry { key: string }
interface HistoryEntries { currentEntry: Entry | null; entries(): Entry[] }

/** Which page a route shows. What only changes part of a page, such as a task's details or a search, is left out. */
export function pageKey(route: Route): string {
  return [route.app, route.view, route.id ?? ''].join('/')
}

/**
 * Gives the function to call as each page opens, which shows a new page from its top. A page reached again with Back or
 * Forward is left where the browser puts it: where the person was on it. A browser that cannot tell shows that from its top too.
 * It only reads the browser's history: writing to it here would cancel a move to another page that is already on its way.
 */
export function pageOpener(win: Window): () => void {
  const history = (win as { navigation?: HistoryEntries }).navigation
  // What is in the history when the app loads has been seen, the page it loads on included.
  const seen = new Set(history?.entries().map((e) => e.key))
  let first = true
  return () => {
    const key = history?.currentEntry?.key
    const again = first || (key !== undefined && seen.has(key))
    first = false
    if (key !== undefined) seen.add(key)
    if (!again && win.scrollY > 0) win.scrollTo(0, 0)
  }
}
