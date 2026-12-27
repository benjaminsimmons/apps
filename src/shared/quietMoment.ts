/** How long a new page is left alone before it counts as quiet, so its last change is kept on the device first. */
export const QUIET_MS = 600

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
const isField = (target: EventTarget | null): target is Field =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement

/**
 * Calls `onQuiet` at moments when leaving the page loses nothing: just after another page of the app has opened, or when the
 * person comes back to the app, and only if nothing has been pressed or typed since that page opened, no box still holds
 * something typed and no dialog is open. Gives the function that stops it.
 */
export function watchQuiet(doc: Document, win: Window, onQuiet: () => void): () => void {
  let touched = false
  let timer = 0
  const typed = new Set<Element>()
  const holds = (field: Element) => field.isConnected && (isField(field) ? field.value !== '' : (field.textContent ?? '') !== '')
  const quiet = () => {
    for (const field of [...typed]) if (!holds(field)) typed.delete(field)
    return !touched && typed.size === 0 && doc.visibilityState !== 'hidden' && !isField(doc.activeElement)
      && doc.querySelector('dialog[open], [role="dialog"], [role="alertdialog"]') === null
  }
  const soon = () => {
    win.clearTimeout(timer)
    timer = win.setTimeout(() => { if (quiet()) onQuiet() }, QUIET_MS)
  }
  const onTouch = () => { touched = true }
  const onInput = (event: Event) => {
    touched = true
    if (event.target instanceof Element) typed.add(event.target)
  }
  // Only the app's own addresses open a page; a link within a page, such as #main, does not.
  const onPage = () => { if (win.location.hash.startsWith('#/')) { touched = false; soon() } }
  const onShown = () => { if (doc.visibilityState !== 'hidden') soon() }
  doc.addEventListener('pointerdown', onTouch, true)
  doc.addEventListener('keydown', onTouch, true)
  doc.addEventListener('input', onInput, true)
  doc.addEventListener('visibilitychange', onShown)
  win.addEventListener('hashchange', onPage)
  return () => {
    win.clearTimeout(timer)
    doc.removeEventListener('pointerdown', onTouch, true)
    doc.removeEventListener('keydown', onTouch, true)
    doc.removeEventListener('input', onInput, true)
    doc.removeEventListener('visibilitychange', onShown)
    win.removeEventListener('hashchange', onPage)
  }
}
