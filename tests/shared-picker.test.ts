// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { PICKER_APP_ID, PICKER_SCRIPT, browserPickerPage, loadPicker, pickFile, type PickerBuilderLike, type PickerLib, type PickerPage } from '../src/shared/picker.ts'

// A fake of Google's picker library: records the builder calls and lets the test answer the callback.
function fakeLib() {
  const calls: string[] = []
  let callback: (data: { action: string; docs?: Array<{ id: string }> }) => void = () => undefined
  class Builder implements PickerBuilderLike {
    addView(view: unknown) { calls.push('addView ' + (view as { ids: string }).ids); return this }
    setOAuthToken(t: string) { calls.push('token ' + t); return this }
    setDeveloperKey(k: string) { calls.push('key ' + k); return this }
    setAppId(id: string) { calls.push('appId ' + id); return this }
    setAuthUser(e: string) { calls.push('authUser ' + e); return this }
    setCallback(cb: typeof callback) { callback = cb; return this }
    build() { return { setVisible: (v: boolean) => { calls.push('visible ' + v) } } }
  }
  class View {
    ids = ''
    constructor(public viewId: string) { calls.push('view ' + viewId) }
    setFileIds(ids: string) { this.ids = ids; return this }
  }
  const lib: PickerLib = { DocsView: View, ViewId: { DOCS: 'all' }, Action: { PICKED: 'picked', CANCEL: 'cancel' }, PickerBuilder: Builder }
  return { lib, calls, answer: (data: Parameters<typeof callback>[0]) => callback(data) }
}

const OPTIONS = { fileId: 'F1', email: 'them@example.com', token: 'TOKEN', apiKey: 'KEY' }

describe('shared picker', () => {
  it('pick-builds: one file, as this person, then shown', () => {
    const f = fakeLib()
    void pickFile(f.lib, OPTIONS)
    expect(f.calls).toEqual(['view all', 'addView F1', 'token TOKEN', 'key KEY', 'appId ' + PICKER_APP_ID, 'authUser them@example.com', 'visible true'])
  })

  it('pick-result: picking the file gives true', async () => {
    const f = fakeLib()
    const result = pickFile(f.lib, OPTIONS)
    f.answer({ action: 'loaded' })
    f.answer({ action: 'picked', docs: [{ id: 'F1' }] })
    expect(await result).toBe(true)
  })

  it('pick-result: picking another file, or closing, gives false', async () => {
    const other = fakeLib()
    const a = pickFile(other.lib, OPTIONS)
    other.answer({ action: 'picked', docs: [{ id: 'F2' }] })
    expect(await a).toBe(false)
    const closed = fakeLib()
    const b = pickFile(closed.lib, OPTIONS)
    closed.answer({ action: 'cancel' })
    expect(await b).toBe(false)
  })

  it('load-ready: an already loaded picker is used as it is', async () => {
    const f = fakeLib()
    const added: string[] = []
    const page: PickerPage = { google: { picker: f.lib }, addScript: (src) => { added.push(src) } }
    expect(await loadPicker(page)).toBe(f.lib)
    expect(added).toEqual([])
  })

  it('load-script: adds Google\'s script, then loads the picker', async () => {
    const f = fakeLib()
    const added: string[] = []
    const page: PickerPage = {
      addScript: (src, onLoad) => {
        added.push(src)
        page.gapi = { load: (name, done) => { added.push('load ' + name); page.google = { picker: f.lib }; done() } }
        onLoad()
      },
    }
    expect(await loadPicker(page)).toBe(f.lib)
    expect(added).toEqual([PICKER_SCRIPT, 'load picker'])
  })

  it('load-script: a script that fails to load rejects', async () => {
    const page: PickerPage = { addScript: (_src, _onLoad, onError) => onError() }
    await expect(loadPicker(page)).rejects.toThrow('Google\'s file picker could not be loaded. Check the internet connection and try again.')
  })

  it('load-script: no picker after loading rejects', async () => {
    const page: PickerPage = { gapi: { load: (_name, done) => done() }, addScript: () => undefined }
    await expect(loadPicker(page)).rejects.toThrow('Google\'s file picker could not be loaded.')
  })

  it('browser-page: reads Google\'s objects from the window and adds scripts to the head', () => {
    const page = browserPickerPage(window)
    expect(page.gapi).toBeUndefined()
    const f = fakeLib()
    ;(window as unknown as { google?: unknown }).google = { picker: f.lib }
    expect(page.google?.picker).toBe(f.lib)
    delete (window as unknown as { google?: unknown }).google
    let loaded = 0
    page.addScript('https://example.com/made-up.js', () => { loaded += 1 }, () => undefined)
    const script = document.head.querySelector('script[src="https://example.com/made-up.js"]') as HTMLScriptElement
    expect(script.async).toBe(true)
    script.dispatchEvent(new Event('load'))
    expect(loaded).toBe(1)
  })
})
