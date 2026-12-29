// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QUIET_MS, watchQuiet } from '../src/shared/quietMoment.ts'

describe('watchQuiet', () => {
  let stop = () => {}
  const quiet = vi.fn()
  const page = (hash = '#/planner') => { window.history.replaceState(null, '', hash); window.dispatchEvent(new Event('hashchange')); vi.advanceTimersByTime(QUIET_MS) }
  const type = (field: HTMLInputElement, text: string) => { field.value = text; field.dispatchEvent(new Event('input', { bubbles: true })) }
  beforeEach(() => { vi.useFakeTimers(); quiet.mockClear(); document.body.innerHTML = '<input id="a"><button>b</button>'; stop = watchQuiet(document, window, quiet) })
  afterEach(() => { stop(); vi.useRealTimers() })
  const box = () => document.querySelector('input') as HTMLInputElement

  it('page: just after a page opens, once it has settled', () => {
    window.history.replaceState(null, '', '#/planner'); window.dispatchEvent(new Event('hashchange'))
    vi.advanceTimersByTime(QUIET_MS - 1)
    expect(quiet).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(quiet).toHaveBeenCalledTimes(1)
  })
  it('pressed: not when something was pressed since the page opened, and not for a link within the page', () => {
    window.history.replaceState(null, '', '#/planner'); window.dispatchEvent(new Event('hashchange'))
    document.querySelector('button')?.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    vi.advanceTimersByTime(QUIET_MS)
    page('#main')
    expect(quiet).not.toHaveBeenCalled()
  })
  it('typed: not while a box still on the page holds something typed; quiet once it is empty or gone', () => {
    type(box(), 'Buy milk')
    page()
    expect(quiet).not.toHaveBeenCalled()
    box().value = ''
    page('#/planner/list/tasks')
    expect(quiet).toHaveBeenCalledTimes(1)
    type(box(), 'Bread')
    box().remove()
    page()
    expect(quiet).toHaveBeenCalledTimes(2)
  })
  it('focus and dialogs: not while a box has the cursor or a dialog is open', () => {
    box().focus(); page()
    box().blur(); document.body.insertAdjacentHTML('beforeend', '<div role="dialog"></div>'); page()
    expect(quiet).not.toHaveBeenCalled()
  })
  it('shown: on coming back to the app, unless something was pressed before leaving it', () => {
    const shown = () => { document.dispatchEvent(new Event('visibilitychange')); vi.advanceTimersByTime(QUIET_MS) }
    shown()
    expect(quiet).toHaveBeenCalledTimes(1)
    document.dispatchEvent(new Event('keydown'))
    shown()
    expect(quiet).toHaveBeenCalledTimes(1)
  })
  it('stop: nothing more is told', () => { stop(); page(); expect(quiet).not.toHaveBeenCalled() })
})
