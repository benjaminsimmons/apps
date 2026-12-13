/** The Google Cloud project the apps' sign-in belongs to. */
export const PICKER_APP_ID = '840422606157'
export const PICKER_SCRIPT = 'https://apis.google.com/js/api.js'
const NOT_LOADED = 'Google\'s file picker could not be loaded. Check the internet connection and try again.'

/** The parts of Google's picker library this file uses. */
export interface PickerLib {
  DocsView: new (viewId: string) => { setFileIds(ids: string): unknown }
  ViewId: { DOCS: string }
  Action: { PICKED: string; CANCEL: string }
  PickerBuilder: new () => PickerBuilderLike
}
export interface PickerBuilderLike {
  addView(view: unknown): PickerBuilderLike
  setOAuthToken(token: string): PickerBuilderLike
  setDeveloperKey(key: string): PickerBuilderLike
  setAppId(id: string): PickerBuilderLike
  setAuthUser(email: string): PickerBuilderLike
  setCallback(callback: (data: { action: string; docs?: Array<{ id: string }> }) => void): PickerBuilderLike
  build(): { setVisible(visible: boolean): void }
}

export interface PickOptions { fileId: string; email: string; token: string; apiKey: string }

/** Shows the picker on one file; true when that file was picked, false when it was closed without it. */
export function pickFile(lib: PickerLib, options: PickOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const view = new lib.DocsView(lib.ViewId.DOCS)
    view.setFileIds(options.fileId)
    new lib.PickerBuilder()
      .addView(view)
      .setOAuthToken(options.token)
      .setDeveloperKey(options.apiKey)
      .setAppId(PICKER_APP_ID)
      .setAuthUser(options.email)
      .setCallback((data: { action: string; docs?: Array<{ id: string }> }) => {
        if (data.action === lib.Action.PICKED) resolve((data.docs ?? []).some((d: { id: string }) => d.id === options.fileId))
        else if (data.action === lib.Action.CANCEL) resolve(false)
      })
      .build()
      .setVisible(true)
  })
}

/** The parts of the page this file uses to load Google's script. */
export interface PickerPage {
  gapi?: { load(name: string, done: () => void): void }
  google?: { picker?: PickerLib }
  addScript(src: string, onLoad: () => void, onError: () => void): void
}

/** Loads Google's picker library once. */
export function loadPicker(page: PickerPage): Promise<PickerLib> {
  const ready = page.google?.picker
  if (ready !== undefined) return Promise.resolve(ready)
  return new Promise((resolve, reject) => {
    const loadLib = () => {
      if (page.gapi === undefined) { reject(new Error(NOT_LOADED)); return }
      page.gapi.load('picker', () => {
        const lib = page.google?.picker
        if (lib === undefined) reject(new Error(NOT_LOADED))
        else resolve(lib)
      })
    }
    if (page.gapi !== undefined) loadLib()
    else page.addScript(PICKER_SCRIPT, loadLib, () => reject(new Error(NOT_LOADED)))
  })
}

/** The real page: Google's `gapi` and `google` from `win`, and scripts added to `win.document.head`. */
export function browserPickerPage(win: Window): PickerPage {
  const scripts = win as unknown as { gapi?: PickerPage['gapi']; google?: PickerPage['google'] }
  return {
    get gapi() { return scripts.gapi },
    get google() { return scripts.google },
    addScript(src, onLoad, onError) {
      const script = win.document.createElement('script')
      script.src = src
      script.async = true
      script.onload = () => onLoad()
      script.onerror = () => onError()
      win.document.head.append(script)
    },
  }
}
