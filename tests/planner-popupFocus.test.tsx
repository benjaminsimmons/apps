// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { fireEvent } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePopupFocus } from '../src/planner/popupFocus.ts'

function Popup() {
  const focus = usePopupFocus<HTMLDivElement>()
  return (
    <div role="dialog" ref={focus.ref} tabIndex={-1} onKeyDown={focus.keepTabInside}>
      <button type="button">First</button>
      <button type="button" disabled>Off</button>
      <input aria-label="Middle" />
      <button type="button">Last</button>
    </div>
  )
}

afterEach(() => { document.body.innerHTML = '' })

describe('usePopupFocus', () => {
  it('take-keyboard: the pop-up has the keyboard as soon as it opens', () => {
    const { getByRole } = render(<Popup />)
    expect(document.activeElement).toBe(getByRole('dialog'))
  })
  it('give-back: closing puts the keyboard back on what opened it, unless it was moved somewhere else', () => {
    const opener = document.createElement('button')
    const other = document.createElement('button')
    document.body.append(opener, other)
    opener.focus()
    render(<Popup />).unmount()
    expect(document.activeElement).toBe(opener)
    const again = render(<Popup />)
    other.focus()
    again.unmount()
    expect(document.activeElement).toBe(other)
    opener.focus()
    const gone = render(<Popup />)
    opener.remove()
    gone.unmount()
    expect(document.activeElement).toBe(document.body)
  })
  it('tab-inside: Tab from the last control goes to the first, and Shift+Tab from the first or the pop-up to the last', () => {
    // jsdom lays nothing out, so every control counts as shown here.
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList)
    const { getByRole, getByText } = render(<Popup />)
    const dialog = getByRole('dialog')
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(getByText('Last'))
    fireEvent.keyDown(getByText('Last'), { key: 'Tab' })
    expect(document.activeElement).toBe(getByText('First'))
    fireEvent.keyDown(getByText('First'), { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(getByText('Last'))
    getByRole('textbox').focus()
    expect(fireEvent.keyDown(getByRole('textbox'), { key: 'Tab' })).toBe(true)
    expect(document.activeElement).toBe(getByRole('textbox'))
    vi.restoreAllMocks()
  })
})
