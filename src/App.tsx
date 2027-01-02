import { useState, useEffect, useLayoutEffect, useMemo, useSyncExternalStore } from 'react'
import type { JSX } from 'react'
import { EDITION } from './shared/edition.ts'
import { currentHash, parseHash } from './shared/router.ts'
import { pageKey, pageOpener } from './shared/pageTop.ts'
import { canPickFolder } from './shared/folderStore.ts'
import { appVersion } from './shared/version.ts'
import { RELEASES, currentVersions, versionParts } from './shared/changelog.ts'
import { placeOf, siteUrl } from './shared/appAddress.ts'
import { PlannerApp } from './planner/PlannerApp.tsx'
import { BUILDER } from './builder/builder.tsx'
import { TripApp } from './trip/TripApp.tsx'
import { MenuApp } from './menu/MenuApp.tsx'
import { ExerciseApp } from './exercise/ExerciseApp.tsx'
import { RetirementApp } from './retirement/RetirementApp.tsx'
import { Launcher } from './home/Launcher.tsx'
import { PrivacyPage } from './home/PrivacyPage.tsx'
import { ChangeLogPage } from './home/ChangeLogPage.tsx'
import { InstallPage } from './home/InstallPage.tsx'
import { AiUsagePage } from './home/AiUsagePage.tsx'
import { AppNotices } from './AppNotices.tsx'
import { AI_LOG_KEY, browserStore, fetchFn, takeSignInReply } from './appConfig.ts'
import { useAppStore } from './useAppStore.ts'
import { useGeminiKey } from './useGeminiKey.ts'
import { useTaskLinks } from './useTaskLinks.ts'
import { useSendWaiting } from './useSendWaiting.ts'
import { setSyncSignIn } from './shared/syncStatus.ts'
import { SyncLine } from './shared/SyncLine.tsx'
import { AttachmentStoreContext } from './shared/attachContext.ts'
import { OneDriveChoiceContext } from './shared/oneDriveChoice.ts'

export { devGeminiKey, DRIVE_RECONNECT, DRIVE_SIGN_IN_FAILED, GEMINI_KEY, GOOGLE_CLIENT_ID, nav, SETTINGS_FILE, SIGN_IN_SCOPE } from './appConfig.ts'

// Who is reading the address, so `go` can tell them straight away rather than wait for the browser's hashchange.
const readers = new Set<() => void>()
function subscribe(onChange: () => void): () => void {
  readers.add(onChange)
  window.addEventListener('hashchange', onChange)
  return () => {
    readers.delete(onChange)
    window.removeEventListener('hashchange', onChange)
  }
}
/** Reads the address, staying on the last one that belongs here while the page leaves for another app's. */
function hashReader(belongs: (hash: string) => boolean): () => string {
  let shown = ''
  return () => {
    if (belongs(window.location.hash)) shown = window.location.hash
    return shown
  }
}
const anywhere = () => true

// The page changes within the click that called `go`, so a key pressed straight after it (Escape on a task's
// details) reaches the new page. The browser's own hashchange comes later and then changes nothing.
const go = (hash: string) => {
  window.location.hash = hash
  readers.forEach((read) => read())
}

/** `belongs` says whether an address is shown here, or at another app's own address. */
export function App({ belongs = anywhere }: { belongs?: (hash: string) => boolean }): JSX.Element {
  const [reply] = useState(takeSignInReply)
  // The snapshot must be the hash string: a new route object on every read loops forever.
  const [readHash] = useState(() => hashReader(belongs))
  const address = useSyncExternalStore(subscribe, readHash)
  const hash = currentHash(address)
  // An old address is put right in the address bar too, so what is copied or saved from it is the new one.
  useEffect(() => { if (hash !== address) window.history.replaceState(null, '', hash) }, [hash, address])
  const route = useMemo(() => parseHash(hash), [hash])
  // Before the page's own effects, so a link to one section of a page still ends at that section.
  const page = pageKey(route)
  const [opened] = useState(() => pageOpener(window))
  useLayoutEffect(() => { opened() }, [page, opened])
  const storage = useAppStore(reply?.kind === 'failed' && !reply.renewal, reply?.service ?? 'drive', reply !== null)
  useSendWaiting(storage.store, route.app)
  const taskLinks = useTaskLinks(storage.store, RELEASES, route.app === 'changes')
  const { geminiKey, onGeminiKey } = useGeminiKey()

  // Sync signs in, or opens the folder, first when that is what stands in the way.
  useEffect(() => {
    setSyncSignIn(storage.reconnect ? storage.onUseDrive : storage.oneDriveReconnect ? storage.onUseOneDrive : storage.folderAsk ? storage.onOpenFolder : null)
  })

  useEffect(() => {
    const name = route.app === 'planner' ? 'Planner' : route.app === 'builder' ? 'App Builder' : route.app === 'trip' ? 'Trip planner' : route.app === 'menu' ? 'Menu planner' : route.app === 'exercise' ? 'Exercise planner' : route.app === 'retirement' ? 'Retirement planner' : route.app === 'privacy' ? 'Privacy' : route.app === 'changes' ? 'What changed' : route.app === 'install' ? 'Install as an app' : route.app === 'ai-usage' ? 'AI usage' : 'Apps'
    document.title = EDITION.test ? EDITION.label + ' - ' + name : name
  }, [route.app])

  const shared = {
    store: storage.store, route, canUseFolder: canPickFolder(window), onUseBrowser: storage.onUseBrowser, onUseFolder: storage.onUseFolder,
    onUseDrive: storage.onUseDrive, geminiKey, onGeminiKey, go, fetchFn,
  }
  let content: JSX.Element
  // App Builder works on Planner's tasks, so it is the same component with its own parts.
  if (route.app === 'planner' || route.app === 'builder') content = <PlannerApp appUrl={siteUrl()} parts={route.app === 'builder' ? BUILDER : undefined} {...shared} sharing={storage.sharing?.planner} />
  else if (route.app === 'trip') content = <TripApp {...shared} sharing={storage.sharing?.trip} />
  else if (route.app === 'menu') content = <MenuApp {...shared} sharing={storage.sharing?.menu} />
  else if (route.app === 'exercise') content = <ExerciseApp {...shared} sharing={storage.sharing?.exercise} />
  else if (route.app === 'retirement') content = <RetirementApp {...shared} sharing={storage.sharing?.retirement} />
  else if (route.app === 'privacy') content = <PrivacyPage />
  else if (route.app === 'changes') content = <ChangeLogPage test={EDITION.test} releases={RELEASES} taskLinks={taskLinks} />
  else if (route.app === 'install') content = <InstallPage app={placeOf(window.location.pathname).app} />
  else if (route.app === 'ai-usage') content = <AiUsagePage store={browserStore} logKey={AI_LOG_KEY} />
  else content = <Launcher />

  return (
    <>
      <AppNotices reconnect={storage.reconnect} renewing={storage.renewing} oneDriveReconnect={storage.oneDriveReconnect} folderAsk={storage.folderAsk} notice={storage.notice}
        onUseDrive={storage.onUseDrive} onUseOneDrive={storage.onUseOneDrive} onOpenFolder={storage.onOpenFolder} onDismiss={storage.clearNotice} />
      <AttachmentStoreContext.Provider value={storage.attachments}>
        <OneDriveChoiceContext.Provider value={storage.onUseOneDrive}>{content}</OneDriveChoiceContext.Provider>
      </AttachmentStoreContext.Provider>
      <p className="app-version">{appVersion(versionParts(currentVersions(RELEASES, EDITION.test), route.app))} · <a href="#/changes">What changed</a> · <a href="#/install">Install</a> · <a href="#/ai-usage">AI usage</a></p>
      <SyncLine asked={storage.renewing || storage.reconnect || storage.oneDriveReconnect || storage.folderAsk} />
    </>
  )
}
