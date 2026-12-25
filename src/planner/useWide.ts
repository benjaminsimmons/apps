/** Whether the window has room for two columns, kept up to date as it changes size ("Planner: build reviews open as a short, structured page"). */
import { useSyncExternalStore } from 'react'

const WIDE = '(min-width: 1024px)'
const query = (): MediaQueryList | null => (typeof window.matchMedia === 'function' ? window.matchMedia(WIDE) : null)

function subscribe(changed: () => void): () => void {
  const q = query()
  q?.addEventListener('change', changed)
  return () => q?.removeEventListener('change', changed)
}

export function useWide(): boolean {
  return useSyncExternalStore(subscribe, () => query()?.matches === true)
}
