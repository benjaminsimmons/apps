import { EDITION } from './shared/edition.ts'
import type { FetchLike } from './shared/driveStore.ts'
import { DRIVE_SCOPE } from './shared/googleAuth.ts'
import { APPDATA_SCOPE } from './shared/userSettings.ts'
import { readSignInReply, saveSignIn, STORAGE_ITEM, type SignInReply } from './shared/driveSignIn.ts'
import { endRenewal } from './shared/driveRenewal.ts'
import { ONEDRIVE_SIGN_IN_ITEM, takeSignInFor, type SignInService } from './shared/oneDriveSignIn.ts'
import { loggingFetch, type LogStore } from './shared/aiLog.ts'
import { parseHash } from './shared/router.ts'

/** The developer's own key from `.env.local`, on the local dev server only. */
export function devGeminiKey(): string {
  if (!import.meta.env.DEV) return ''
  const key: unknown = import.meta.env.VITE_GEMINI_TEST_KEY
  return typeof key === 'string' ? key.trim() : ''
}

/** A sign-in reply, with the service it came from. `renewal` is true when the app asked by itself, not the person. */
export type TakenSignIn = SignInReply & { service: SignInService; renewal: boolean }

/** Takes a Google Drive or OneDrive sign-in reply from the address, keeps it, and puts the address back. */
export function takeSignInReply(): TakenSignIn | null {
  const reply = readSignInReply(window.location.hash, Date.now())
  if (reply === null) return null
  const service = takeSignInFor(window.localStorage, EDITION.prefix)
  if (reply.kind === 'signed-in') {
    if (service === 'onedrive') saveSignIn(window.localStorage, EDITION.prefix, reply.token, reply.expiresAt, ONEDRIVE_SIGN_IN_ITEM)
    else saveSignIn(window.localStorage, EDITION.prefix, reply.token, reply.expiresAt)
    window.localStorage.setItem(EDITION.prefix + STORAGE_ITEM, service)
  }
  const renewal = service === 'drive' && endRenewal(window.localStorage, EDITION.prefix, Date.now())
  window.history.replaceState(null, '', window.location.pathname + window.location.search + reply.state)
  return { ...reply, service, renewal }
}

/** 'apps:gemini-key' in the main version, 'apps-test:gemini-key' in the test version. */
export const GEMINI_KEY = EDITION.prefix + 'gemini-key'
/** The user's private settings file in their hidden Drive app data folder; the test version keeps its own. */
export const SETTINGS_FILE = EDITION.test ? 'test-settings.json' : 'settings.json'
/** What the Google sign-in asks for: the app's own Drive files, and the hidden app data folder for settings. */
export const SIGN_IN_SCOPE = DRIVE_SCOPE + ' ' + APPDATA_SCOPE
/** The Google sign-in client for Google Drive (the Google Cloud project "Apps"). Public by design, not a secret. */
export const GOOGLE_CLIENT_ID = '840422606157-jgehf3berpq98g851bgmlinvfja8jieh.apps.googleusercontent.com'
/** The Microsoft sign-in client for OneDrive. Public by design, not a secret. `''` until it is registered, which hides Use OneDrive. */
export const MICROSOFT_CLIENT_ID: string = ''
export const FOLDER_DB = EDITION.prefix + 'folder'
export const DRIVE_RECONNECT = 'Your Google Drive sign-in has run out. Sign in again to keep saving there.'
export const DRIVE_RENEWING = 'Renewing your Google Drive sign-in…'
export const DRIVE_SIGN_IN_FAILED = 'Google Drive sign-in did not finish, so your data stays where it was.'
export const ONEDRIVE_RECONNECT = 'Your OneDrive sign-in has run out. Sign in again to keep saving there.'
export const ONEDRIVE_SIGN_IN_FAILED = 'OneDrive sign-in did not finish, so your data stays where it was.'
/** Leaving the page for Google's or Microsoft's sign-in. `replace` leaves no step for the Back button. An object, so tests can replace both. */
export const nav: { to(url: string): void; replace(url: string): void } = { to: (url) => window.location.assign(url), replace: (url) => window.location.replace(url) }

/** Where this browser keeps its AI usage log ("Apps: an AI usage log"); the test version keeps its own. */
export const AI_LOG_KEY = EDITION.prefix + 'ai-log'
/** This browser's localStorage, read only when used. */
export const browserStore: LogStore = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => { window.localStorage.setItem(key, value) },
  removeItem: (key) => { window.localStorage.removeItem(key) },
}
/** The apps' fetch: every call to Gemini is also logged in this browser, under the app that made it. */
export const fetchFn: FetchLike = loggingFetch((url, init) => window.fetch(url, init), browserStore, AI_LOG_KEY, () => new Date(), () => parseHash(window.location.hash).app)
/** The browser key for Google's file picker, set at build time; restricted by Google to the Picker and the apps' own sites. */
export const PICKER_KEY: unknown = import.meta.env.VITE_PICKER_KEY
export const DRIVE_PREFIX = EDITION.test ? 'test-' : ''
