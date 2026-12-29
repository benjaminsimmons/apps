import { useEffect } from 'react'
import { GeminiKeyForm } from '../shared/GeminiKeyForm.tsx'
import { StoreChoices } from '../shared/StoreChoices.tsx'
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
  hasGeminiKey: boolean
  /** Saves the key; `keep` false uses it for this visit only. `''` removes it. */
  onGeminiKey: (key: string, keep?: boolean) => void
  /** Claude's own copy section (`ClaudeCopy.tsx`), shown straight after where tasks are saved. */
  claude?: ReactNode
  /** The changes Claude proposes, with Accept and Dismiss; its heading has the id `proposals-title`. */
  proposals?: ReactNode
  /** The task layouts section (`LayoutsEditor.tsx`), shown whether the extras are on or not. */
  layouts?: ReactNode
  /** The id of a section's heading to open the page at, for example `proposals-title`. */
  jumpTo?: string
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
  const { jumpTo } = props
  useEffect(() => { if (jumpTo !== undefined) jump(jumpTo) }, [jumpTo])
  // Each section's name in the menu and the id of its heading; the Claude, custom fields and task layouts headings come from their own files.
  const sections: [string, string][] = [
    ['Where your tasks are saved', 'store-title'],
    ...(props.claude !== undefined ? [["Claude's own copy", 'claude-copy-title'] as [string, string]] : []),
    ...(props.proposals !== undefined ? [['Proposed changes', 'proposals-title'] as [string, string]] : []),
    ['Planning extras', 'extras-title'],
    ...(props.layouts !== undefined ? [['Custom fields', 'fields-title'], ['Task layouts', 'layouts-title']] as [string, string][] : []),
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
        <StoreChoices things="tasks" storeLabel={props.storeLabel} canUseFolder={props.canUseFolder}
          onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} />
      </section>
      {props.claude}
      {props.proposals}
      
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
      
      {props.onMoveButtons !== undefined && (
        <section aria-labelledby="ordering-title">
          <h2 id="ordering-title">Ordering</h2>
          <div className="check">
            <input 
              type="checkbox" 
              id="move-buttons" 
              checked={props.moveButtons} 
              onChange={(e) => props.onMoveButtons?.(e.target.checked)} 
            />
            <label htmlFor="move-buttons">Show move up and down buttons</label>
          </div>
          <p>Tasks and steps can be dragged into order. These buttons move them one place at a time, without dragging.</p>
        </section>
      )}
      
      <section aria-labelledby="ai-title">
      <h2 id="ai-title">AI helper (optional)</h2>
      <p>Optional, and safe to ignore: everything else works without it. A Gemini key lets Planner suggest the steps for a task, using everything in the task, and the rest of its list if you choose. To get a free key, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. It is sent only to Google.</p>
      
      <GeminiKeyForm hasGeminiKey={props.hasGeminiKey} onGeminiKey={props.onGeminiKey} keyInputId="gemini-key" removeClassName="danger" />
      </section>
    </section>
  )
}
