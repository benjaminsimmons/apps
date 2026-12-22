import { useState } from 'react'

/** The flag kept in this browser under `key`: true only when `true` was saved, false when nothing was or the browser keeps nothing. */
export function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

/** An on or off choice of this device only, such as a hidden side panel, kept in this browser under `key` and never merged. */
export function useStoredFlag(key: string): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState<boolean>(() => readFlag(key))
  const set = (next: boolean) => {
    setOn(next)
    try {
      localStorage.setItem(key, String(next))
    } catch {
      // The browser will not keep it; the choice still holds until the page is reloaded.
    }
  }
  return [on, set]
}
