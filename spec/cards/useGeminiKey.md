# useGeminiKey.ts

**File:** `src/useGeminiKey.ts`
**Tests:** `tests/useGeminiKey.test.ts`
**Depends on:** `src/shared/edition.ts`, `src/shared/driveSignIn.ts`, `src/shared/userSettings.ts`, `src/appConfig.ts`

## Purpose
The user's Gemini key: kept in this browser and, while signed in to Drive, in the user's own settings there.

## Interface
```ts
export interface GeminiKeyApi {
  geminiKey: string
  /** Saves a new key, or forgets it when the key is `''`. */
  onGeminiKey: (key: string) => void
}

export function useGeminiKey(): GeminiKeyApi
```

## Rules
- **gemini-key**: the key starts as `window.localStorage.getItem(GEMINI_KEY) ?? devGeminiKey()`. `onGeminiKey(key)` stores it under `GEMINI_KEY`, or removes that item when `key` is `''`, and updates the state.
- **drive-key**: while Drive is the chosen storage and a sign-in is saved, the key also lives in the user's hidden Drive app data, in `SETTINGS_FILE` (exported: `'test-settings.json'` in the test version, `'settings.json'` in the main one), through `settingsStore(fetchFn, getToken, SETTINGS_FILE)` from `driveSettings()` in the Shape. `onGeminiKey` then also saves `{ geminiApiKey: key }`, or `{ geminiApiKey: null }` for `''` so Remove key clears both copies. When `App` starts, it reads the settings once: a key in Drive with none in this browser is stored under `GEMINI_KEY` and shown; a key in this browser with none in Drive is saved to Drive. A failed settings call changes nothing and shows nothing. The developer key from `devGeminiKey()` is never saved to Drive.

## Out of scope
The box that takes the key, which is in each Settings page.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
  /** Saves a new key, or forgets it when the key is `''`. */
  onGeminiKey: (key: string) => void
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

  const onGeminiKey = (key: string) => {
    if (key === '') {
      window.localStorage.removeItem(GEMINI_KEY)
    } else {
      window.localStorage.setItem(GEMINI_KEY, key)
    }
    setGeminiKey(key)
    driveSettings()?.save({ geminiApiKey: key === '' ? null : key }, new Date()).catch(() => undefined)
  }
  return { geminiKey, onGeminiKey }
}
```
