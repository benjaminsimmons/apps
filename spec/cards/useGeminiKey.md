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
- **visit-only**: `onGeminiKey(key, keep)` takes `keep`, true when left out. With `keep` false the key is used now (`geminiKey` is it) but saved nowhere: `GEMINI_KEY` is removed from localStorage and the Drive settings get `geminiApiKey: null`, so a key saved before is forgotten too ("Apps: a warning and a tick box before the Gemini key is saved").
- **drive-key**: while Drive is the chosen storage and a sign-in is saved, the key also lives in the user's hidden Drive app data, in `SETTINGS_FILE` (exported: `'test-settings.json'` in the test version, `'settings.json'` in the main one), through `settingsStore(fetchFn, getToken, SETTINGS_FILE)` from `driveSettings()` in the Shape. `onGeminiKey` then also saves `{ geminiApiKey: key }`, or `{ geminiApiKey: null }` for `''` so Remove key clears both copies. When `App` starts, it reads the settings once: a key in Drive with none in this browser is stored under `GEMINI_KEY` and shown; a key in this browser with none in Drive is saved to Drive. A failed settings call changes nothing and shows nothing. The developer key from `devGeminiKey()` is never saved to Drive.

## Out of scope
The box that takes the key, which is in each Settings page.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  /** Saves a new key, or forgets it when the key is `''`. */
  onGeminiKey: (key: string) => void
=======
  /** Saves a new key, or forgets it when the key is `''`. With `keep` false the key is used for this visit only: saved nowhere, and any saved key is forgotten. */
  onGeminiKey: (key: string, keep?: boolean) => void
>>>>>>> REPLACE
<<<<<<< SEARCH
  const onGeminiKey = (key: string) => {
    if (key === '') {
=======
  const onGeminiKey = (key: string, keep = true) => {
    const saved = keep ? key : ''
    if (saved === '') {
>>>>>>> REPLACE
<<<<<<< SEARCH
      window.localStorage.setItem(GEMINI_KEY, key)
=======
      window.localStorage.setItem(GEMINI_KEY, saved)
>>>>>>> REPLACE
<<<<<<< SEARCH
    driveSettings()?.save({ geminiApiKey: key === '' ? null : key }, new Date()).catch(() => undefined)
=======
    driveSettings()?.save({ geminiApiKey: saved === '' ? null : saved }, new Date()).catch(() => undefined)
>>>>>>> REPLACE
```
