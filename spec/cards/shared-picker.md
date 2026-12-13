# shared picker.ts

**File:** `src/shared/picker.ts`
**Tests:** `tests/shared-picker.test.ts`
**Depends on:** none

## Purpose
Opens Google's file picker on one shared file, so the person accepting a share can let their copy of the app
read it (#282 (Apps: share an app with another person through Google Drive, merged automatically)). The apps
use Drive's narrow access, which only covers files the app made or the person picked. Tested with two real
accounts on 13 December 2026: given the file's id, the picker shows only that file; picking it makes it readable,
and it stays readable after its owner changes it. The picker must be told the person's address, or it runs as
the browser's first Google account and shows nothing.

## Interface
```ts
/** The Google Cloud project the apps' sign-in belongs to. */
export const PICKER_APP_ID = '840422606157'
export const PICKER_SCRIPT = 'https://apis.google.com/js/api.js'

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
export function pickFile(lib: PickerLib, options: PickOptions): Promise<boolean>

/** The parts of the page this file uses to load Google's script. */
export interface PickerPage {
  gapi?: { load(name: string, done: () => void): void }
  google?: { picker?: PickerLib }
  addScript(src: string, onLoad: () => void, onError: () => void): void
}
/** Loads Google's picker library once. */
export function loadPicker(page: PickerPage): Promise<PickerLib>
/** The real page: Google's `gapi` and `google` from `win`, and scripts added to `win.document.head`. */
export function browserPickerPage(win: Window): PickerPage
```

## Rules
- **pick-builds**: `pickFile` builds one picker with `addView(new lib.DocsView(lib.ViewId.DOCS))` after calling `setFileIds(options.fileId)` on that view, `setOAuthToken(options.token)`, `setDeveloperKey(options.apiKey)`, `setAppId(PICKER_APP_ID)`, `setAuthUser(options.email)` and a callback, then calls `build().setVisible(true)`.
- **pick-result**: the promise resolves when the callback gets `Action.PICKED` (to true when one of `docs` has the id `options.fileId`, otherwise false) or `Action.CANCEL` (to false). Any other action, such as the picker loading, is ignored.
- **load-ready**: when `page.google.picker` is already there, `loadPicker` resolves to it without adding a script.
- **load-script**: otherwise, when `page.gapi` is missing it adds `PICKER_SCRIPT` with `addScript`; once the script has loaded (or straight away when `gapi` was there), it calls `page.gapi.load('picker', done)`, and `done` resolves to `page.google.picker`. A script that fails to load, or no picker after loading, rejects with `Error('Google\'s file picker could not be loaded. Check the internet connection and try again.')`.

- **browser-page**: `browserPickerPage(win)` reads `gapi` and `google` from `win` each time they are asked for, and `addScript(src, onLoad, onError)` appends a `<script>` with that `src`, `async` true, and those load and error handlers, to `win.document.head`.

## Shape
The whole file, exactly:
```ts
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
      .setCallback((data) => {
        if (data.action === lib.Action.PICKED) resolve((data.docs ?? []).some((d) => d.id === options.fileId))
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
```

## Out of scope
Where the browser key comes from (`VITE_PICKER_KEY`, set at build time, see `src/App.tsx`), and what happens
after a pick (`src/shared/sharing.ts`).
