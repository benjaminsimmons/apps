import { useState } from 'react'

/** Where this browser remembers that the Menu planner's left menu is hidden. A setting of this device only, never merged. */
export const NAV_HIDDEN_KEY = 'menu-nav-hidden'

function readHidden(): boolean {
  try {
    return localStorage.getItem(NAV_HIDDEN_KEY) === 'true'
  } catch {
    return false
  }
}

/** Whether the left menu is hidden on a computer, and a setter that remembers the choice in this browser. */
export function useNavHidden(): [boolean, (hidden: boolean) => void] {
  const [hidden, setHidden] = useState<boolean>(readHidden)
  const set = (next: boolean) => {
    setHidden(next)
    try {
      localStorage.setItem(NAV_HIDDEN_KEY, String(next))
    } catch {
      // The browser will not keep it; the menu still hides until the page is reloaded.
    }
  }
  return [hidden, set]
}
