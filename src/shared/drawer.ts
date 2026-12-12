import { useCallback, useEffect, useState } from 'react'
import { routeHash, type Route } from './router.ts'

export interface Drawer {
  open: boolean
  /** The menu button: opens the menu, or closes it when open. */
  toggle: () => void
  /** Closes the menu and leaves the keyboard where it is (a menu link was picked, a search was made). */
  close: () => void
  /** Closes the menu and puts the keyboard on the menu button (Escape, or a tap on the backdrop). */
  dismiss: () => void
}

/** `controls` is the id of the app's menu, which the menu button names in its `aria-controls`. */
export function useDrawer(route: Route, controls: string): Drawer {
  const [open, setOpen] = useState(false)
  const key = routeHash(route)
  const [seen, setSeen] = useState(key)
  if (key !== seen) {
    setSeen(key)
    setOpen(false)
  }

  const dismiss = useCallback(() => {
    setOpen(false)
    document.querySelector<HTMLElement>(`[aria-controls="${controls}"]`)?.focus()
  }, [controls])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') dismiss() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, dismiss])

  return { open, toggle: () => setOpen(!open), close: () => setOpen(false), dismiss }
}
