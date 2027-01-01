import { currentHash, parseHash } from './router.ts'

/** The apps that have an address of their own, by its last part (`/apps/menu/` is the Menu planner's). Each installs from there. */
export const APP_NAMES: Record<string, string> = {
  planner: 'Planner', builder: 'App Builder', trip: 'Trip planner', menu: 'Menu planner', exercise: 'Exercise planner', retirement: 'Retirement planner',
}

const hasAddress = (app: string): boolean => Object.hasOwn(APP_NAMES, app)

/** Where the site starts, for example `/apps/test/`, and the app whose own address this is; '' at the app list. */
export function placeOf(pathname: string): { root: string; app: string } {
  const folder = /^(.*\/)([^/]+)\/?$/.exec(pathname.replace(/index\.html$/, ''))
  if (folder !== null && hasAddress(folder[2])) return { root: folder[1], app: folder[2] }
  return { root: pathname.replace(/[^/]*$/, ''), app: '' }
}

/** The full address of the site's start, or of a file from there, whichever app's address the page is at. */
export function siteUrl(file = ''): string {
  return window.location.origin + placeOf(window.location.pathname).root + file
}

/** What a sign-in brings back, so it can return to this page: the app whose address this is, then the page. */
export function returnState(pathname: string, hash: string): string {
  return placeOf(pathname).app + (hash === '' ? '#/' : hash)
}

/** The app a sign-in reply goes back to, or null when the hash is not a reply. Google and Microsoft return to the site's start. */
function replyApp(hash: string): string | null {
  const reply = new URLSearchParams(hash.slice(1))
  if (!reply.has('access_token') && !reply.has('error')) return null
  const [, app = '', page = ''] = /^([a-z]*)(#.*)$/.exec(reply.get('state') ?? '') ?? []
  return app !== '' ? app : parseHash(currentHash(page)).app
}

/**
 * The address to go to when this page belongs at another one, or null when it is where it belongs. The app list and the
 * apps each have an address; other pages, such as Privacy, open wherever they are asked for.
 */
export function addressFor(pathname: string, hash: string): string | null {
  const { root, app: here } = placeOf(pathname)
  const replying = replyApp(hash)
  if (replying !== null) return hasAddress(replying) && replying !== here ? root + replying + '/' + hash : null
  const wanted = currentHash(hash)
  const { app } = parseHash(wanted)
  if (hasAddress(app)) return app === here ? null : root + app + '/' + wanted
  return app === '' && hash !== '' && here !== '' ? root + '#/' : null
}
