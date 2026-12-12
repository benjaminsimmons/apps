import type { JSX, ReactNode } from 'react'
import { useState } from 'react'

export interface SettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null until Google Drive has been set up for these apps; the Drive button is then hidden. */
  onUseDrive: (() => void) | null
  extras: boolean
  onExtras: (on: boolean) => void
  hasGeminiKey: boolean
  onGeminiKey: (key: string) => void
  children?: ReactNode
}

export function SettingsView(props: SettingsViewProps): JSX.Element {
  const [geminiKey, setGeminiKey] = useState('')
  const [statusMessage, setStatusMessage] = useState<ReactNode>(null)

  const handleGeminiSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = geminiKey.trim()
    if (trimmed) {
      props.onGeminiKey(trimmed)
      setGeminiKey('')
      setStatusMessage('Key saved.')
    } else {
      setStatusMessage('Paste your key into the box first.')
    }
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Settings</h1>
      
      <h2>Where your tasks are saved</h2>
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <p>This browser keeps tasks on this device only. A folder on this computer can be inside OneDrive, Dropbox or Google Drive for desktop, so your tasks sync to your other computers.</p>
      <p>
        <button type="button" onClick={props.onUseBrowser}>Keep in this browser</button>
        {props.canUseFolder && (
          <button type="button" onClick={props.onUseFolder}>Use a folder on this computer</button>
        )}
        {props.onUseDrive !== null && (
          <button type="button" onClick={props.onUseDrive}>Use Google Drive</button>
        )}
      </p>
      
      <h2>Planning extras</h2>
      <p>
        <input 
          type="checkbox" 
          id="extras" 
          checked={props.extras} 
          onChange={(e) => props.onExtras(e.target.checked)} 
        />
        <label htmlFor="extras">Show areas, priorities and Focus plans</label>
      </p>
      {props.extras && props.children}
      
      <h2>AI helper (optional)</h2>
      <p>Optional, and safe to ignore: everything else works without it. A Gemini key lets Planner suggest the steps for a task. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key stays in this browser and is sent only to Google.</p>
      <form onSubmit={handleGeminiSubmit}>
        <p>
          <label htmlFor="gemini-key">Your Gemini key</label>
          <input 
            id="gemini-key" 
            type="password" 
            autoComplete="off"
            value={geminiKey}
            onChange={(e) => setGeminiKey(e.target.value)}
          />
        </p>
        <p>
          <button type="submit">Save key</button>
        </p>
        {statusMessage && <p role="status">{statusMessage}</p>}
      </form>
      
      {props.hasGeminiKey && (
        <>
          <p>A key is saved in this browser.</p>
          <p><button type="button" onClick={() => props.onGeminiKey('')}>Remove key</button></p>
        </>
      )}
    </section>
  )
}
