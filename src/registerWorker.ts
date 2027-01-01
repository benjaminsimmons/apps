import type { RegisterSW } from './shared/pwaUpdate.ts'

/** The parts of the browser's service worker support this file uses. */
export type WorkerSupport = Pick<ServiceWorkerContainer, 'controller' | 'register' | 'addEventListener'>

/**
 * Registers the site's one service worker, which covers every app's address, so it is always named from the site's start:
 * the plugin's own `registerSW` names it from the page. Gives what switches to a waiting version.
 */
export function workerRegister(root: string, workers: WorkerSupport | undefined, reload: () => void): RegisterSW {
  return ({ onNeedRefresh }) => {
    let registration: ServiceWorkerRegistration | null = null
    let told = false
    const waiting = () => {
      if (told) return
      told = true
      // Whichever page switches, every open one reloads, so none runs the old version against the new files.
      workers?.addEventListener('controllerchange', reload)
      onNeedRefresh?.()
    }
    const watch = (worker: ServiceWorker | null) => {
      worker?.addEventListener('statechange', () => { if (worker.state === 'installed' && workers?.controller) waiting() })
    }
    void workers?.register(root + 'sw.js', { scope: root }).then((made) => {
      registration = made
      if (made.waiting !== null && workers.controller) waiting()
      watch(made.installing)
      made.addEventListener('updatefound', () => watch(made.installing))
    }, () => undefined)
    return async () => { registration?.waiting?.postMessage({ type: 'SKIP_WAITING' }) }
  }
}
