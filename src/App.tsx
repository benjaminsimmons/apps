import { useState, useEffect, useMemo, useSyncExternalStore } from 'react'
import type { JSX } from 'react'
import { parseHash } from './shared/router.ts'
import { browserStore, type TextStore } from './shared/storage.ts'
import { folderStore, canPickFolder } from './shared/folderStore.ts'
import { driveStore, type FetchLike } from './shared/driveStore.ts'
import { googleTokenGetter, DRIVE_SCOPE } from './shared/googleAuth.ts'
import { PlannerApp } from './planner/PlannerApp.tsx'
import { TripApp } from './trip/TripApp.tsx'
import { Launcher } from './home/Launcher.tsx'
import { PrivacyPage } from './home/PrivacyPage.tsx'

export const GEMINI_KEY = 'apps:gemini-key'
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
  const [store, setStore] = useState<TextStore>(() => browserStore(window.localStorage))
  const [geminiKey, setGeminiKey] = useState(() => window.localStorage.getItem(GEMINI_KEY) ?? '')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    document.title = route.app === 'planner' ? 'Planner' : route.app === 'trip' ? 'Trip planner' : route.app === 'privacy' ? 'Privacy' : 'Apps'
  }, [route.app])

  const onUseBrowser = () => { setNotice(''); setStore(browserStore(window.localStorage)) }
  const onUseFolder = () => {
    (window as unknown as { showDirectoryPicker(options: { mode: 'readwrite' }): Promise<unknown> }).showDirectoryPicker({ mode: 'readwrite' }).then(
      (handle) => { setNotice(''); setStore(folderStore(handle as unknown as import('./shared/folderStore.ts').FolderHandleLike)) },
      () => undefined,
    )
  }
  const onUseDrive = () => {
    const google = (window as unknown as { google?: unknown }).google
    if (GOOGLE_CLIENT_ID === '' || google === undefined) { 
      setNotice(DRIVE_NOT_READY); 
      return 
    }
    setNotice('')
    setStore(driveStore(fetchFn, googleTokenGetter(google as unknown as import('./shared/googleAuth.ts').GoogleLike, GOOGLE_CLIENT_ID, DRIVE_SCOPE, () => Date.now())))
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
    page = <PlannerApp 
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
  } else if (route.app === 'trip') {
    page = <TripApp 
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
  } else if (route.app === 'privacy') {
    page = <PrivacyPage />
  } else {
    page = <Launcher />
  }
  
  return (
    <>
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
