# shared GeminiKeyForm.tsx

**File:** `src/shared/GeminiKeyForm.tsx`
**Tests:** `tests/shared-GeminiKeyForm.test.tsx`
**Depends on:** none

## Purpose
The Gemini key box the apps' Settings pages share ("Apps: a warning and a tick box before the Gemini key is saved"): before saving it says
where the key will be kept, and a tick box chooses whether to keep it or use it for this visit only.

## Interface
```ts
export const KEY_WHERE: string
export interface GeminiKeyFormProps { hasGeminiKey: boolean; onGeminiKey: (key: string, keep?: boolean) => void; keyInputId: string; removeClassName?: string }
export function GeminiKeyForm(props: GeminiKeyFormProps): JSX.Element
```

## Rules
- **warning**: a `<form className="key-form">`: the visible `<label htmlFor={keyInputId}>` `Your Gemini key`, a password `<input>` (`autoComplete="off"`, `aria-describedby` `keyInputId + '-where'`), then `<p className="hint" id={keyInputId + '-where'}>` reading `KEY_WHERE` (the test holds it), then a tick box `Keep the key after this visit`, ticked to start, inside its `<label>`, then the `Save key` submit button. The warning and the tick box come before the button.
- **keep**: saving with an empty box shows `<p role="status">` `Paste your key into the box first.` and calls nothing. Ticked, it calls `onGeminiKey(trimmed)` and shows `Key saved.`; unticked, `onGeminiKey(trimmed, false)` and `Key in use until you close or reload this page. It is not saved.` The box empties.
- **remove**: when `hasGeminiKey`, a `<p>` reading `A key is saved in this browser, and in your Google Drive when you use it.`, or `A key is in use for this visit only.` after a key was last saved unticked here, then a `Remove key` button calling `onGeminiKey('')`, with `className` `removeClassName` when given (Planner passes `danger`), else `secondary`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type FormEvent, type JSX } from 'react'

/** Shown before the key is saved ("Apps: a warning and a tick box before the Gemini key is saved"). */
export const KEY_WHERE = 'If you keep it, the key is saved in this browser on this device and, while you use Google Drive, in a hidden settings file in your own Drive, so your other devices have it. Anyone who can open this browser can use it. If you do not keep it, it is used only until you close or reload this page.'

export interface GeminiKeyFormProps {
  hasGeminiKey: boolean
  /** Saves the key; `keep` false uses it for this visit only. `''` removes it. */
  onGeminiKey: (key: string, keep?: boolean) => void
  /** The id of the key box, for example `menu-gemini-key`. */
  keyInputId: string
  /** The Remove key button's class: `secondary` unless given (Planner uses `danger`, like its other delete buttons). */
  removeClassName?: string
}

/** The Gemini key box shared by the apps' Settings pages: where the key will be kept, a tick box to keep it, and Remove key. */
export function GeminiKeyForm(props: GeminiKeyFormProps): JSX.Element {
  const [key, setKey] = useState('')
  const [keep, setKeep] = useState(true)
  const [status, setStatus] = useState('')
  const [kept, setKept] = useState(true)

  const save = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = key.trim()
    if (trimmed === '') {
      setStatus('Paste your key into the box first.')
      return
    }
    if (keep) props.onGeminiKey(trimmed)
    else props.onGeminiKey(trimmed, false)
    setKey('')
    setKept(keep)
    setStatus(keep ? 'Key saved.' : 'Key in use until you close or reload this page. It is not saved.')
  }

  return (
    <>
      <form className="key-form" onSubmit={save}>
        <label htmlFor={props.keyInputId}>Your Gemini key</label>
        <input id={props.keyInputId} type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} aria-describedby={props.keyInputId + '-where'} />
        <p className="hint" id={props.keyInputId + '-where'}>{KEY_WHERE}</p>
        <label>
          <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
          Keep the key after this visit
        </label>
        <button type="submit">Save key</button>
      </form>
      {status && <p role="status">{status}</p>}
      {props.hasGeminiKey && (
        <>
          <p>{kept ? 'A key is saved in this browser, and in your Google Drive when you use it.' : 'A key is in use for this visit only.'}</p>
          <button type="button" className={props.removeClassName ?? 'secondary'} onClick={() => props.onGeminiKey('')}>Remove key</button>
        </>
      )}
    </>
  )
}
```
