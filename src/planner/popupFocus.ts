import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react'

/** What a pop-up needs to keep the keyboard: a ref for its outer element, and a Tab handler for its onKeyDown. */
export interface PopupFocus<T extends HTMLElement> {
  ref: RefObject<T | null>
  /** Call for every key press in the pop-up: Tab and Shift+Tab go round its own controls, never the page behind it. */
  keepTabInside: (event: KeyboardEvent) => void
}

const STOPS = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'

/** The pop-up takes the keyboard when it opens, and gives it back to what opened it when it closes,
 * unless the person has already moved it somewhere else. Its element needs tabIndex={-1}. */
export function usePopupFocus<T extends HTMLElement>(): PopupFocus<T> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const popup = ref.current
    const active = document.activeElement
    const opener = active instanceof HTMLElement && active !== document.body && !popup?.contains(active) ? active : null
    popup?.focus({ preventScroll: true })
    return () => {
      const now = document.activeElement
      if (opener?.isConnected && (now === null || now === document.body || popup?.contains(now))) opener.focus({ preventScroll: true })
    }
  }, [])

  const keepTabInside = (event: KeyboardEvent) => {
    const popup = ref.current
    if (event.key !== 'Tab' || popup === null) return
    const stops = Array.from(popup.querySelectorAll<HTMLElement>(STOPS)).filter((e) => !e.matches(':disabled') && e.getClientRects().length > 0)
    if (stops.length === 0) return
    const first = stops[0]
    const last = stops[stops.length - 1]
    const active = document.activeElement
    if (event.shiftKey && (active === first || active === popup)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }
  return { ref, keepTabInside }
}
