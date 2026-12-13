# shared pwaUpdate.ts

**File:** `src/shared/pwaUpdate.ts`
**Tests:** `tests/shared-pwaUpdate.test.ts`
**Depends on:** none

## Purpose
Tells the user when a new version of the apps has been downloaded, instead of switching silently
(#277 (Apps: polish installing as an app (names, install help, each app installable on its own))). The service
worker is registered at start-up with `registerSW` from `virtual:pwa-register` (see `main.tsx`), which calls
back when a new version is waiting; the App shows a notice with a Reload button that switches to it.

## Interface
```ts
/** The shape of `registerSW` from `virtual:pwa-register`. */
export type RegisterSW = (options: { onNeedRefresh?: () => void }) => (reloadPage?: boolean) => Promise<void>
export const UPDATE_READY: string
/** Registers the service worker; call once, at start-up. */
export function startUpdates(register: RegisterSW): void
export function updateReady(): boolean
/** Calls `listener` once a new version is waiting; gives a function that stops listening. */
export function onUpdateReady(listener: () => void): () => void
/** Switches to the waiting version and reloads the page. */
export function reloadToUpdate(): void
/** For tests: back to the state before `startUpdates`. */
export function resetUpdates(): void
```

## Rules
- **text**: `UPDATE_READY` is `'A new version of the apps is ready.'`
- **start**: `startUpdates(register)` calls `register` once with an `onNeedRefresh`; until that is called `updateReady()` is false.
- **ready**: once `onNeedRefresh` is called, `updateReady()` is true and every listener added with `onUpdateReady` is called; a listener removed with the function it gave is not.
- **reload**: `reloadToUpdate()` calls the function `register` gave with `true`; before `startUpdates` it does nothing.

## Shape
The whole file, exactly:
```ts
/** The shape of `registerSW` from `virtual:pwa-register`. */
export type RegisterSW = (options: { onNeedRefresh?: () => void }) => (reloadPage?: boolean) => Promise<void>

export const UPDATE_READY = 'A new version of the apps is ready.'

let update: ((reloadPage?: boolean) => Promise<void>) | null = null
let ready = false
const listeners = new Set<() => void>()

/** Registers the service worker; call once, at start-up. */
export function startUpdates(register: RegisterSW): void {
  update = register({
    onNeedRefresh: () => {
      ready = true
      for (const listener of [...listeners]) listener()
    },
  })
}

export function updateReady(): boolean {
  return ready
}

/** Calls `listener` once a new version is waiting; gives a function that stops listening. */
export function onUpdateReady(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** Switches to the waiting version and reloads the page. */
export function reloadToUpdate(): void {
  if (update !== null) void update(true)
}

/** For tests: back to the state before `startUpdates`. */
export function resetUpdates(): void {
  update = null
  ready = false
  listeners.clear()
}
```

## Out of scope
Showing the notice (the App does that) and how the service worker is built (`vite.config.ts`).
