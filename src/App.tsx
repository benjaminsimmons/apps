import { useState, useEffect, useMemo, useSyncExternalStore } from 'react'
import type { JSX } from 'react'
import { EDITION } from './shared/edition.ts'
import { parseHash } from './shared/router.ts'
import { browserStore, type TextStore } from './shared/storage.ts'
import { folderStore, canPickFolder, type FolderHandleLike } from './shared/folderStore.ts'
import { driveStore, type FetchLike } from './shared/driveStore.ts'
import { DRIVE_SCOPE } from './shared/googleAuth.ts'
import { APPDATA_SCOPE, settingsStore } from './shared/userSettings.ts'
import { appVersion } from './shared/version.ts'
import { namedStore, readSignInReply, saveSignIn, savedToken, signInUrl, STORAGE_ITEM, type SignInReply } from './shared/driveSignIn.ts'
import { PlannerApp } from './planner/PlannerApp.tsx'
import { TripApp } from './trip/TripApp.tsx'
import { MenuApp } from './menu/MenuApp.tsx'
import { ExerciseApp } from './exercise/ExerciseApp.tsx'
import { Launcher } from './home/Launcher.tsx'
import { PrivacyPage } from './home/PrivacyPage.tsx'
import { ChangeLogPage } from './home/ChangeLogPage.tsx'
import { RELEASES, currentVersions, versionParts } from './shared/changelog.ts'

/** The developer's own key from `.env.local`, on the local dev server only. */
export function devGeminiKey(): string {
  if (!import.meta.env.DEV) return ''
  const key: unknown = import.meta.env.VITE_GEMINI_TEST_KEY
  return typeof key === 'string' ? key.trim() : ''
}

function takeSignInReply(): SignInReply | null {
  const reply = readSignInReply(window.location.hash, Date.now())
  if (reply === null) return null
  if (reply.kind === 'signed-in') {
    saveSignIn(window.localStorage, EDITION.prefix, reply.token, reply.expiresAt)
    window.localStorage.setItem(EDITION.prefix + STORAGE_ITEM, 'drive')
  }
  window.history.replaceState(null, '', window.location.pathname + window.location.search + reply.state)
  return reply
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}
function readHash(): string {
  return window.location.hash
}

/** 'apps:gemini-key' in the main version, 'apps-test:gemini-key' in the test version. */
export const GEMINI_KEY = EDITION.prefix + 'gemini-key'
/** The user's private settings file in their hidden Drive app data folder; the test version keeps its own. */
export const SETTINGS_FILE = EDITION.test ? 'test-settings.json' : 'settings.json'
/** What the Google sign-in asks for: the app's own Drive files, and the hidden app data folder for settings. */
export const SIGN_IN_SCOPE = DRIVE_SCOPE + ' ' + APPDATA_SCOPE
/** The Google sign-in client for Google Drive (the Google Cloud project "Apps"). Public by design, not a secret. */
export const GOOGLE_CLIENT_ID = '840422606157-jgehf3berpq98g851bgmlinvfja8jieh.apps.googleusercontent.com'
export const DRIVE_RECONNECT = 'Your Google Drive sign-in has run out. Sign in again to keep saving there.'
export const DRIVE_SIGN_IN_FAILED = 'Google Drive sign-in did not finish, so your data stays where it was.'
/** Leaving the page for Google's sign-in. An object, so tests can replace `to`. */
export const nav: { to(url: string): void } = { to: (url) => window.location.assign(url) }

const fetchFn: FetchLike = (url, init) => window.fetch(url, init)

/** The settings file in Drive while a sign-in is saved; null otherwise. It never shows the reconnect notice. */
function driveSettings() {
  if (window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM) !== 'drive') return null
  const token = savedToken(window.localStorage, EDITION.prefix, Date.now())
  if (token === '') return null
  return settingsStore(fetchFn, () => Promise.resolve(token), SETTINGS_FILE)
}

export function App(): JSX.Element {
  const [reply] = useState(takeSignInReply)
  // The snapshot must be the hash string: a new route object on every read loops forever.
  const hash = useSyncExternalStore(subscribe, readHash)
  const route = useMemo(() => parseHash(hash), [hash])
  const driveChosen = () => window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM) === 'drive'
  const [reconnect, setReconnect] = useState(() => driveChosen() && savedToken(window.localStorage, EDITION.prefix, Date.now()) === '')
  const driveFor = (): TextStore => {
    const drive = namedStore(driveStore(fetchFn, () => {
      const token = savedToken(window.localStorage, EDITION.prefix, Date.now())
      if (token !== '') return Promise.resolve(token)
      setReconnect(true)
      return Promise.reject(new Error(DRIVE_RECONNECT))
    }), EDITION.test ? 'test-' : '')
    const local = browserStore(window.localStorage, EDITION.prefix)
    return {
      ...drive,
      async read(name) {
        const text = await drive.read(name)
        if (text !== null) return text
        const kept = await local.read(name)
        if (kept !== null) await drive.write(name, kept)
        return kept
      },
    }
  }
  const [store, setStore] = useState<TextStore>(() => (driveChosen() ? driveFor() : browserStore(window.localStorage, EDITION.prefix)))
  const [geminiKey, setGeminiKey] = useState(() => window.localStorage.getItem(GEMINI_KEY) ?? devGeminiKey())
  const [notice, setNotice] = useState(reply?.kind === 'failed' ? DRIVE_SIGN_IN_FAILED : '')
  const leaveDrive = () => { window.localStorage.removeItem(EDITION.prefix + STORAGE_ITEM); setReconnect(false) }

  // After a Drive sign-in, the key follows the user: Drive's copy fills an empty browser, and a browser's key fills an empty Drive.
  useEffect(() => {
    const settings = driveSettings()
    if (settings === null) return
    settings.get().then((saved) => {
      const inDrive = typeof saved.geminiApiKey === 'string' ? saved.geminiApiKey : ''
      const here = window.localStorage.getItem(GEMINI_KEY) ?? ''
      if (inDrive !== '' && here === '') {
        window.localStorage.setItem(GEMINI_KEY, inDrive)
        setGeminiKey(inDrive)
      } else if (inDrive === '' && here !== '') {
        return settings.save({ geminiApiKey: here }, new Date())
      }
    }).catch(() => undefined)
  }, [])

  useEffect(() => {
    const name = route.app === 'planner' ? 'Planner' : route.app === 'trip' ? 'Trip planner' : route.app === 'menu' ? 'Menu planner' : route.app === 'exercise' ? 'Exercise planner' : route.app === 'privacy' ? 'Privacy' : route.app === 'changes' ? 'What changed' : 'Apps'
    document.title = EDITION.test ? EDITION.label + ' - ' + name : name
  }, [route.app])

  const onUseBrowser = () => { setNotice(''); leaveDrive(); setStore(browserStore(window.localStorage, EDITION.prefix)) }
  const onUseFolder = () => {
    ;(window as unknown as { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<FolderHandleLike> }).showDirectoryPicker({ mode: 'readwrite' }).then(
      (handle) => { setNotice(''); leaveDrive(); setStore(folderStore(handle)) },
      () => undefined,
    )
  }
  const onUseDrive = () => {
    setNotice('')
    const state = window.location.hash === '' ? '#/' : window.location.hash
    nav.to(signInUrl(GOOGLE_CLIENT_ID, window.location.origin + window.location.pathname, SIGN_IN_SCOPE, state))
  }
  const onGeminiKey = (key: string) => {
    if (key === '') {
      window.localStorage.removeItem(GEMINI_KEY)
    } else {
      window.localStorage.setItem(GEMINI_KEY, key)
    }
    setGeminiKey(key)
    driveSettings()?.save({ geminiApiKey: key === '' ? null : key }, new Date()).catch(() => undefined)
  }
  const go = (hash: string) => { window.location.hash = hash }

  let page: JSX.Element
  if (route.app === 'planner') page = <PlannerApp store={store} route={route} appUrl={window.location.origin + window.location.pathname} canUseFolder={canPickFolder(window)} onUseBrowser={onUseBrowser} onUseFolder={onUseFolder} onUseDrive={onUseDrive} geminiKey={geminiKey} onGeminiKey={onGeminiKey} go={go} fetchFn={fetchFn} />
  else if (route.app === 'trip') page = <TripApp store={store} route={route} canUseFolder={canPickFolder(window)} onUseBrowser={onUseBrowser} onUseFolder={onUseFolder} onUseDrive={onUseDrive} geminiKey={geminiKey} onGeminiKey={onGeminiKey} go={go} fetchFn={fetchFn} />
  else if (route.app === 'menu') page = <MenuApp store={store} route={route} canUseFolder={canPickFolder(window)} onUseBrowser={onUseBrowser} onUseFolder={onUseFolder} onUseDrive={onUseDrive} geminiKey={geminiKey} onGeminiKey={onGeminiKey} go={go} fetchFn={fetchFn} />
  else if (route.app === 'exercise') page = <ExerciseApp store={store} route={route} canUseFolder={canPickFolder(window)} onUseBrowser={onUseBrowser} onUseFolder={onUseFolder} onUseDrive={onUseDrive} geminiKey={geminiKey} onGeminiKey={onGeminiKey} go={go} fetchFn={fetchFn} />
  else if (route.app === 'privacy') page = <PrivacyPage />
  else if (route.app === 'changes') page = <ChangeLogPage test={EDITION.test} releases={RELEASES} />
  else page = <Launcher />

  return (
    <>
      {EDITION.test && <p className="edition-banner">Test version. What you save here is kept apart from the main version.</p>}
      {reconnect && (
        <div role="alert" className="notice">
          <p>{DRIVE_RECONNECT}</p>
          <button type="button" onClick={onUseDrive}>Reconnect Google Drive</button>
        </div>
      )}
      {notice !== '' && (
        <div role="status" className="notice">
          <p>{notice}</p>
          <button type="button" onClick={() => { setNotice(''); document.getElementById('main')?.focus() }}>Dismiss</button>
        </div>
      )}
      {page}
      <p className="app-version">{appVersion(versionParts(currentVersions(RELEASES, EDITION.test), route.app))} · <a href="#/changes">What changed</a></p>
    </>
  )
}
