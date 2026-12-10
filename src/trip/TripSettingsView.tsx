import type { FormEvent, JSX } from 'react'
import { useState } from 'react'

export interface TripSettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null until Google Drive has been set up; the button is then hidden. */
  onUseDrive: (() => void) | null
  hasGeminiKey: boolean
  onGeminiKey: (key: string) => void
}

export function TripSettingsView(props: TripSettingsViewProps): JSX.Element {
  const [geminiKey, setGeminiKey] = useState('')
  const [status, setStatus] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!geminiKey.trim()) {
      setStatus('Paste your key into the box first.')
      return
    }
    props.onGeminiKey(geminiKey.trim())
    setGeminiKey('')
    setStatus('Key saved.')
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Settings</h1>
      
      <h2>Where your trips are saved</h2>
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <p>This browser keeps trips on this device only. A folder on this computer can be inside OneDrive, Dropbox or Google Drive for desktop, so your trips sync to your other computers.</p>
      
      <div className="choices">
        <button type="button" onClick={props.onUseBrowser}>Keep in this browser</button>
        {props.canUseFolder && (
          <button type="button" onClick={props.onUseFolder}>Use a folder on this computer</button>
        )}
        {props.onUseDrive && (
          <button type="button" onClick={props.onUseDrive}>Use Google Drive</button>
        )}
      </div>

      <h2>AI helper (optional)</h2>
      <p>Optional, and safe to ignore: everything else works without it. A Gemini key lets Trip planner fill in a booking from a confirmation email you paste. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key stays in this browser and is sent only to Google, with the email you paste.</p>
      
      <form onSubmit={handleSubmit}>
        <label htmlFor="trip-gemini-key">Your Gemini key</label>
        <input id="trip-gemini-key" type="password" autoComplete="off" value={geminiKey} onChange={(e) => setGeminiKey(e.target.value)} />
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
