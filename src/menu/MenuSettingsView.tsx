import { useState, type FormEvent, type JSX } from 'react'

export interface MenuSettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null when Google Drive cannot be used; the button is then hidden. */
  onUseDrive: (() => void) | null
  hasGeminiKey: boolean
  onGeminiKey: (key: string) => void
}

export function MenuSettingsView(props: MenuSettingsViewProps): JSX.Element {
  const [key, setKey] = useState('')
  const [status, setStatus] = useState('')

  const save = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = key.trim()
    if (trimmed === '') {
      setStatus('Paste your key into the box first.')
      return
    }
    props.onGeminiKey(trimmed)
    setKey('')
    setStatus('Key saved.')
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Settings</h1>
      
      <h2>Where your meals are saved</h2>
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <p>This browser keeps meals on this device only. A folder on this computer can be inside OneDrive, Dropbox or Google Drive for desktop, so your meals sync to your other computers.</p>
      
      <div className="choices">
        <button type="button" onClick={props.onUseBrowser}>Keep in this browser</button>
        {props.canUseFolder && (
          <button type="button" onClick={props.onUseFolder}>Use a folder on this computer</button>
        )}
        {props.onUseDrive !== null && (
          <button type="button" onClick={props.onUseDrive}>Use Google Drive</button>
        )}
      </div>
      
      <h2>AI helper (optional)</h2>
      <p>Optional, and safe to ignore: everything else works without it. A Gemini key lets Menu planner read best-before dates it could not make out by itself, when you ask it to. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key stays in this browser and is sent only to Google, with the words you ask it to read.</p>
      
      <form onSubmit={save}>
        <label htmlFor="menu-gemini-key">Your Gemini key</label>
        <input id="menu-gemini-key" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
        <button type="submit">Save key</button>
      </form>
      
      {status && <p role="status">{status}</p>}
      
      {props.hasGeminiKey && (
        <>
          <p>A key is saved in this browser.</p>
          <button type="button" className="secondary" onClick={() => props.onGeminiKey('')}>Remove key</button>
        </>
      )}
    </section>
  )
}
