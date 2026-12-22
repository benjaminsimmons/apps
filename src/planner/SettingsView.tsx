import { useState } from 'react'
import type { JSX, ReactNode } from 'react'

export interface SettingsViewProps {
  storeLabel: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null until Google Drive has been set up for these apps; the Drive button is then hidden. */
  onUseDrive: (() => void) | null
  extras: boolean
  onExtras: (on: boolean) => void
  /** The move buttons setting; the Ordering section shows only when `onMoveButtons` is given. */
  moveButtons?: boolean
  onMoveButtons?: (on: boolean) => void
  /** The repository for task links (GitHub or Azure DevOps), as `owner/name`; the Code links section shows only when `onRepo` is given. */
  repo?: string
  /** Saves the repository, or removes it when blank; false when it could not be read. */
  onRepo?: (text: string) => boolean
  hasGeminiKey: boolean
  onGeminiKey: (key: string) => void
  /** Claude's own copy section (`ClaudeCopy.tsx`), shown straight after where tasks are saved. */
  claude?: ReactNode
  /** The task layouts section (`LayoutsEditor.tsx`), shown whether the extras are on or not. */
  layouts?: ReactNode
  children?: ReactNode
}

/** Moves to a section: its heading takes the focus, which also scrolls it into view. */
function jump(id: string): void {
  const heading = document.getElementById(id)
  if (heading === null) return
  heading.tabIndex = -1
  heading.focus()
}

export function SettingsView(props: SettingsViewProps): JSX.Element {
  const [status, setStatus] = useState<ReactNode>(null)
  const [repoStatus, setRepoStatus] = useState('')
  // Each section's name in the menu and the id of its heading; the Claude, custom fields and task layouts headings come from their own files.
  const sections: [string, string][] = [
    ['Where your tasks are saved', 'store-title'],
    ...(props.claude !== undefined ? [["Claude's own copy", 'claude-copy-title'] as [string, string]] : []),
    ['Planning extras', 'extras-title'],
    ...(props.layouts !== undefined ? [['Custom fields', 'fields-title'], ['Task layouts', 'layouts-title']] as [string, string][] : []),
    ...(props.onRepo !== undefined ? [['Code links', 'code-title'] as [string, string]] : []),
    ...(props.onMoveButtons !== undefined ? [['Ordering', 'ordering-title'] as [string, string]] : []),
    ['AI helper', 'ai-title'],
  ]
  
  return (
    <section aria-labelledby="view-title" className="settings-page">
      <h1 id="view-title">Settings</h1>
      <nav className="settings-menu" aria-label="Settings sections">
        <ul>
          {sections.map(([name, id]) => (
            <li key={id}><button type="button" className="secondary" onClick={() => { jump(id) }}>{name}</button></li>
          ))}
        </ul>
      </nav>
      
      <section aria-labelledby="store-title">
      <h2 id="store-title">Where your tasks are saved</h2>
      <p>Saved in: <strong>{props.storeLabel}</strong></p>
      <p>This browser keeps tasks on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your tasks sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. This choice is for all the apps.</p>
      
      <div className="choices">
        <button type="button" onClick={props.onUseBrowser}>Keep in this browser</button>
        {props.canUseFolder && <button type="button" onClick={props.onUseFolder}>Use a folder</button>}
        {props.onUseDrive !== null && <button type="button" onClick={props.onUseDrive}>Use Google Drive</button>}
      </div>
      </section>
      
      {props.claude}
      
      <section aria-labelledby="extras-title">
      <h2 id="extras-title">Planning extras</h2>
      <div className="check">
        <input 
          type="checkbox" 
          id="extras" 
          checked={props.extras} 
          onChange={(e) => props.onExtras(e.target.checked)} 
        />
        <label htmlFor="extras">Show areas, priorities and Focus plans</label>
      </div>
      <p>This also shows a task's size and token boxes in its details, and the Focus plan that is running at the top of the menu.</p>
      {props.extras && props.children}
      </section>
      
      {props.layouts}
      
      {props.onRepo !== undefined && (
        <section aria-labelledby="code-title">
          <h2 id="code-title">Code links</h2>
          <p>With the planning extras on, a task's details have Spec cards and Branch. Name the repository they are in, on GitHub (owner/name, or its address) or Azure DevOps (its address), and each card and the branch becomes a link that opens it.</p>
          <form className="repo-form" onSubmit={(e) => {
            e.preventDefault()
            const input = e.currentTarget.querySelector('input') as HTMLInputElement
            const text = input.value
            if (props.onRepo?.(text) === true) setRepoStatus(text.trim() === '' ? 'Repository removed.' : 'Repository saved.')
            else setRepoStatus('')
          }}>
            <label htmlFor="repo">Repository</label>
            <input id="repo" type="text" autoComplete="off" placeholder="owner/name" defaultValue={props.repo ?? ''} />
            <button type="submit">Save repository</button>
            {repoStatus !== '' && <p role="status">{repoStatus}</p>}
          </form>
        </section>
      )}
      
      {props.onMoveButtons !== undefined && (
        <section aria-labelledby="ordering-title">
          <h2 id="ordering-title">Ordering</h2>
          <div className="check">
            <input 
              type="checkbox" 
              id="move-buttons" 
              checked={props.moveButtons} 
              onChange={(e) => props.onMoveButtons!(e.target.checked)} 
            />
            <label htmlFor="move-buttons">Show move up and down buttons</label>
          </div>
          <p>Tasks and steps can be dragged into order. These buttons move them one place at a time, without dragging.</p>
        </section>
      )}
      
      <section aria-labelledby="ai-title">
      <h2 id="ai-title">AI helper (optional)</h2>
      <p>Optional, and safe to ignore: everything else works without it. A Gemini key lets Planner suggest the steps for a task, using everything in the task, and the rest of its list if you choose. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive, so your other devices have it too. It is sent only to Google.</p>
      
      <form className="key-form" onSubmit={(e) => {
        e.preventDefault()
        const input = e.currentTarget.querySelector('input') as HTMLInputElement
        const trimmed = input.value.trim()
        if (trimmed) {
          props.onGeminiKey(trimmed)
          input.value = ''
          setStatus(<p role="status">Key saved.</p>)
        } else {
          setStatus(<p role="status">Paste your key into the box first.</p>)
        }
      }}>
        <label htmlFor="gemini-key">Your Gemini key</label>
        <input 
          id="gemini-key" 
          type="password" 
          autoComplete="off"
        />
        <button type="submit">Save key</button>
        {status}
      </form>
      
      {props.hasGeminiKey && (
        <>
          <p>A key is saved in this browser, and in your Google Drive when you use it.</p>
          <button type="button" className="danger" onClick={() => props.onGeminiKey('')}>Remove key</button>
        </>
      )}
      </section>
    </section>
  )
}
