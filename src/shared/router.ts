export interface Route {
  /** The app, for example `planner`; empty for the home screen. */
  app: string
  /** The screen inside the app, for example `my-day`; empty for the app's first screen. */
  view: string
  /** An item on that screen, for example a list's id; null when there is none. */
  id: string | null
  params: Record<string, string>
}

/** Apps whose address has changed, old to new. */
const MOVED: Record<string, string> = { budget: 'retirement' }

/** Planner's pages that App Builder has now, so a link kept from before still opens. */
const TO_BUILDER = /^#\/planner\/(agents|review|waiting)(?=[/?]|$)/

/** The pages that are now tabs of App Builder's Sprints page, and its old Focus plans page. */
const TO_SPRINTS = /^#\/(?:builder\/focus|(?:planner|builder)\/sprint-(pick|review))(\/[^?]*)?(\?|$)/

const sprintsHash = (_: string, page: string | undefined, id = '', query: string): string =>
  '#/builder/sprints' + id + (page === undefined ? query : '?tab=' + (page === 'pick' ? 'choose' : 'review') + (query === '?' ? '&' : ''))

/** The address to use for one that may be from before its app or page moved, with the rest of it kept. */
export function currentHash(hash: string): string {
  return hash.replace(TO_SPRINTS, sprintsHash).replace(TO_BUILDER, '#/builder/$1').replace(/^#\/([^/?]+)/, (whole, app: string) => (Object.hasOwn(MOVED, app) ? '#/' + MOVED[app] : whole))
}

export function parseHash(hash: string): Route {
  if (!hash || hash === '#' || hash === '#/') {
    return { app: '', view: '', id: null, params: {} }
  }

  // Remove the leading # and split by ? to get path and params
  const [path, search] = hash.startsWith('#') ? hash.substring(1).split('?') : hash.split('?')
  
  // Parse URLSearchParams for params
  const params = search ? Object.fromEntries(new URLSearchParams(search)) : {}
  
  // Split the path into segments
  const segments = path.split('/').filter(Boolean)
  
  if (segments.length === 0) {
    return { app: '', view: '', id: null, params }
  }
  
  const app = segments[0]
  let view = ''
  let id: string | null = null
  
  if (segments.length >= 2) {
    view = segments[1]
  }
  
  if (segments.length >= 3) {
    id = decodeURIComponent(segments[2])
  }
  
  return { app, view, id, params }
}

export function routeHash(route: { app: string; view?: string; id?: string | null; params?: Record<string, string> }): string {
  const { app, view, id, params } = route
  
  let path = '#/'
  
  if (app) {
    path += app
  }
  
  if (view) {
    path += `/${view}`
  }
  
  if (id !== undefined && id !== null && id !== '') {
    path += `/${encodeURIComponent(id)}`
  }
  
  const searchParams = new URLSearchParams()
  
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      searchParams.append(key, value)
    }
  }
  
  if (searchParams.toString()) {
    path += `?${searchParams.toString()}`
  }
  
  return path
}
