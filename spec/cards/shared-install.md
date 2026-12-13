# shared install.ts

**File:** `src/shared/install.ts`
**Tests:** `tests/shared-install.test.ts`
**Depends on:** none

## Purpose
Lets each app install as its own icon (#277 (Apps: polish installing as an app (names, install help, each app
installable on its own))). The build writes one install manifest per app (`manifest-planner.webmanifest` and so
on, see `vite.config.ts`) beside the app list's own `manifest.webmanifest`. While an app is open, the page points
the browser at that app's manifest and icon, so installing from the Menu planner gives a "Menu planner" icon that
opens straight into it. On the app list, the Privacy page and the other shared pages it points back at "Apps".

## Interface
```ts
/** The apps that install on their own, by their address after `#/`. */
export const INSTALL_APPS: Record<string, string>
/** The manifest file for this page: `manifest-<app>.webmanifest` for an app above, otherwise `manifest.webmanifest`. */
export function manifestFor(app: string): string
/** The home screen name: the app's name, or `Apps`; the test version adds ` (test)`. */
export function installName(app: string, test: boolean): string
/** Points the page's manifest link, home screen icon and home screen name at this page's app. */
export function setInstallLinks(doc: Document, app: string, test: boolean): void
```

## Rules
- **apps**: `INSTALL_APPS` is `{ planner: 'Planner', trip: 'Trip planner', menu: 'Menu planner', exercise: 'Exercise planner' }`.
- **manifest**: `manifestFor('menu')` is `'manifest-menu.webmanifest'`; `manifestFor('')`, `manifestFor('privacy')` and `manifestFor('changes')` are `'manifest.webmanifest'`.
- **name**: `installName('menu', false)` is `'Menu planner'`; `installName('', false)` is `'Apps'`; `installName('menu', true)` is `'Menu planner (test)'`.
- **links**: `setInstallLinks` sets the `href` of `<link rel="manifest">` to `'./' + manifestFor(app)`; the `href` of `<link rel="apple-touch-icon">` to `'./icons/' + app + '-180.png'` for an app in `INSTALL_APPS`, otherwise `'./apple-touch-icon.png'`; and the `content` of `<meta name="apple-mobile-web-app-title">` to `installName(app, test)`. Each element is created in `doc.head` when it is missing, so calling it twice leaves one of each.

## Shape
The whole file, exactly:
```ts
/** The apps that install on their own, by their address after `#/`. */
export const INSTALL_APPS: Record<string, string> = {
  planner: 'Planner', trip: 'Trip planner', menu: 'Menu planner', exercise: 'Exercise planner',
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
```

## Out of scope
Writing the manifests and icons (`vite.config.ts` and `scripts/make_app_icons.py`), and when to call it (the App does that on every change of page).
