import type { JSX } from 'react'

/** A Clear button for the date or reminder box with this id. `what` names the box for screen readers. */
export function ClearDate({ box, what }: { box: string; what: string }): JSX.Element {
  const clear = () => {
    const input = document.getElementById(box)
    if (!(input instanceof HTMLInputElement) || input.value === '') return
    // The browser's own setter, then an input event, so React sees it as if the user had emptied the box.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  return <button type="button" className="secondary" onClick={clear}>Clear{' '}<span className="sr-only">{what}</span></button>
}
