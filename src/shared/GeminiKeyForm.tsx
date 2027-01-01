import { useState, type FormEvent, type JSX } from 'react'

/** Shown before the key is saved ("Apps: a warning and a tick box before the Gemini key is saved"). */
export const KEY_WHERE = 'If you keep it, the key is saved on this device and, while you use Google Drive, in your own Drive, so your other devices have it too. Anyone who can open this browser can use it. If you do not keep it, it is forgotten when you close or reload this page, or go to another app.'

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
    setStatus(keep ? 'Key saved.' : 'Key in use until you close or reload this page, or go to another app. It is not saved.')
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
