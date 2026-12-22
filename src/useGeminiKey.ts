import { useEffect, useState } from 'react'
import { EDITION } from './shared/edition.ts'
import { savedToken, STORAGE_ITEM } from './shared/driveSignIn.ts'
import { settingsStore } from './shared/userSettings.ts'
import { devGeminiKey, fetchFn, GEMINI_KEY, SETTINGS_FILE } from './appConfig.ts'

/** The settings file in Drive while a sign-in is saved; null otherwise. It never shows the reconnect notice. */
function driveSettings() {
  if (window.localStorage.getItem(EDITION.prefix + STORAGE_ITEM) !== 'drive') return null
  const token = savedToken(window.localStorage, EDITION.prefix, Date.now())
  if (token === '') return null
  return settingsStore(fetchFn, () => Promise.resolve(token), SETTINGS_FILE)
}

export interface GeminiKeyApi {
  geminiKey: string
  /** Saves a new key, or forgets it when the key is `''`. With `keep` false the key is used for this visit only: saved nowhere, and any saved key is forgotten. */
  onGeminiKey: (key: string, keep?: boolean) => void
}

/** The user's Gemini key: kept in this browser and, while signed in, in the user's own Drive settings. */
export function useGeminiKey(): GeminiKeyApi {
  const [geminiKey, setGeminiKey] = useState(() => window.localStorage.getItem(GEMINI_KEY) ?? devGeminiKey())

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

  const onGeminiKey = (key: string, keep = true) => {
    const saved = keep ? key : ''
    if (saved === '') {
      window.localStorage.removeItem(GEMINI_KEY)
    } else {
      window.localStorage.setItem(GEMINI_KEY, saved)
    }
    setGeminiKey(key)
    driveSettings()?.save({ geminiApiKey: saved === '' ? null : saved }, new Date()).catch(() => undefined)
  }
  return { geminiKey, onGeminiKey }
}
