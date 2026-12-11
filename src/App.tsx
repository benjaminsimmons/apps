import { useState, useEffect, useMemo, useSyncExternalStore } from 'react'
import type { JSX } from 'react'
import { EDITION } from './shared/edition.ts'
import { parseHash } from './shared/router.ts'
import { browserStore, type TextStore } from './shared/storage.ts'
import { folderStore, canPickFolder, type FolderHandleLike } from './shared/folderStore.ts'
import { driveStore, type FetchLike } from './shared/driveStore.ts'
import { googleTokenGetter, DRIVE_SCOPE, type GoogleLike } from './shared/googleAuth.ts'
import { PlannerApp } from './planner/PlannerApp.tsx'
import { TripApp } from './trip/TripApp.tsx'
import { Launcher } from './home/Launcher.tsx'
import { PrivacyPage } from './home/PrivacyPage.tsx'

interface PickerWindow { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<FolderHandleLike> }
interface GoogleWindow { google?: GoogleLike }

/** 'apps:gemini-key' in the main version, 'apps-test:gemini-key' in the test version. */
export const GEMINI_KEY = EDITION.prefix + 'gemini-key'
/** The Google sign-in client for Google Drive. Empty until the owner sets one up. */
export const GOOGLE_CLIENT_ID = ''
export const DRIVE_NOT_READY = 'Google Drive is not ready yet: it needs a one-time setup by the people who run these apps. Until then, keep your tasks in this browser or in a folder.'

const fetchFn: FetchLike = (url, init) => window.fetch(url, init)

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}
function readHash(): string {
  return window.location.hash
}

export function App(): JSX.Element {
  // The snapshot must be the hash string: a new route object on every read loops forever.
  const hash = useSyncExternalStore(subscribe, readHash)
  const route = useMemo(() => parseHash(hash), [hash])
  const [store, setStore] = useState<TextStore>(() => browserStore(window.localStorage, EDITION.prefix))
  const [geminiKey, setGeminiKey] = useState(() => window.localStorage.getItem(GEMINI_KEY) ?? '')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const name = route.app === 'planner' ? 'Planner' : route.app === 'trip' ? 'Trip planner' : route.app === 'privacy' ? 'Privacy' : 'Apps'
    document.title = EDITION.test ? EDITION.label + ' - ' + name : name
  }, [route.app])

  const onUseBrowser = () => { setNotice(''); setStore(browserStore(window.localStorage, EDITION.prefix)) }
  const onUseFolder = () => {
    (window as unknown as PickerWindow).showDirectoryPicker({ mode: 'readwrite' }).then(
      (handle) => { setNotice(''); setStore(folderStore(handle)) },
      () => undefined,
    )
  }
  const onUseDrive = () => {
    const google = (window as unknown as GoogleWindow).google
    if (GOOGLE_CLIENT_ID === '' || google === undefined) { setNotice(DRIVE_NOT_READY); return }
    setNotice('')
    setStore(driveStore(fetchFn, googleTokenGetter(google, GOOGLE_CLIENT_ID, DRIVE_SCOPE, () => Date.now())))
  }
  
  const onGeminiKey = (key: string) => {
    if (key === '') {
      window.localStorage.removeItem(GEMINI_KEY)
    } else {
      window.localStorage.setItem(GEMINI_KEY, key)
    }
    setGeminiKey(key)
  }
  
  const go = (hash: string) => {
    window.location.hash = hash
  }

  let page: JSX.Element
  if (route.app === 'planner') {
    page = (
      <PlannerApp 
        store={store} 
        route={route} 
        appUrl={window.location.origin + window.location.pathname}
        canUseFolder={canPickFolder(window)}
        onUseBrowser={onUseBrowser}
        onUseFolder={onUseFolder}
        onUseDrive={GOOGLE_CLIENT_ID === '' ? null : onUseDrive}
        geminiKey={geminiKey}
        onGeminiKey={onGeminiKey}
        go={go}
        fetchFn={fetchFn}
      />
    )
  } else if (route.app === 'trip') {
    page = (
      <TripApp 
        store={store} 
        route={route} 
        canUseFolder={canPickFolder(window)}
        onUseBrowser={onUseBrowser}
        onUseFolder={onUseFolder}
        onUseDrive={GOOGLE_CLIENT_ID === '' ? null : onUseDrive}
        geminiKey={geminiKey}
        onGeminiKey={onGeminiKey}
        go={go}
        fetchFn={fetchFn}
      />
    )
  } else if (route.app === 'privacy') {
    page = <PrivacyPage />
  } else {
    page = <Launcher />
  }
  
  return (
    <>
      {EDITION.test && (
        <p className="edition-banner">Test version. What you save here is kept apart from the main version.</p>
      )}
      {notice !== '' && (
        <div role="status" className="notice">
          <p>{notice}</p>
          <button type="button" onClick={() => setNotice('')}>Dismiss</button>
        </div>
      )}
      {page}
    </>
  )
}
