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
