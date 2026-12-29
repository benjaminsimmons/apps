/** The apps that install on their own, by their address after `#/`. */
export const INSTALL_APPS: Record<string, string> = {
  planner: 'Planner', builder: 'App Builder', trip: 'Trip planner', menu: 'Menu planner', exercise: 'Exercise planner', retirement: 'Retirement planner',
}

function isInstallApp(app: string): boolean {
  return Object.prototype.hasOwnProperty.call(INSTALL_APPS, app)
}

/** The manifest file for this page: `manifest-<app>.webmanifest` for an app above, otherwise `manifest.webmanifest`. */
export function manifestFor(app: string): string {
  return isInstallApp(app) ? 'manifest-' + app + '.webmanifest' : 'manifest.webmanifest'
}

/** The home screen name: the app's name, or `Apps`; the test version adds ` (test)`. */
export function installName(app: string, test: boolean): string {
  return (isInstallApp(app) ? INSTALL_APPS[app] : 'Apps') + (test ? ' (test)' : '')
}

function headElement(doc: Document, selector: string, make: () => HTMLElement): HTMLElement {
  const found = doc.head.querySelector<HTMLElement>(selector)
  if (found !== null) return found
  const made = make()
  doc.head.appendChild(made)
  return made
}

/** Points the page's manifest link, home screen icon and home screen name at this page's app. */
export function setInstallLinks(doc: Document, app: string, test: boolean): void {
  const link = (rel: string) => () => { const l = doc.createElement('link'); l.rel = rel; return l }
  headElement(doc, 'link[rel="manifest"]', link('manifest')).setAttribute('href', './' + manifestFor(app))
  const icon = isInstallApp(app) ? './icons/' + app + '-180.png' : './apple-touch-icon.png'
  headElement(doc, 'link[rel="apple-touch-icon"]', link('apple-touch-icon')).setAttribute('href', icon)
  const meta = () => { const m = doc.createElement('meta'); m.name = 'apple-mobile-web-app-title'; return m }
  headElement(doc, 'meta[name="apple-mobile-web-app-title"]', meta).setAttribute('content', installName(app, test))
}
