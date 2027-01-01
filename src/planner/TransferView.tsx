import { useState } from 'react'
import type { JSX } from 'react'
import { PasteImport } from './PasteImport.tsx'
import type { PasteRow } from './paste.ts'
import { claudeUrl, importPrompt } from '../shared/askClaude.ts'
import { siteUrl } from '../shared/appAddress.ts'

export interface TransferViewProps {
  appUrl: string
  defaultList: string
  /** Gives how many documents of finished work could not be read, so are not in the backup. */
  onExportJson: () => void | Promise<number>
  onExportCsv: () => void
  /** True when the backup was restored. */
  onRestore: (backupText: string) => boolean
  onImport: (rows: PasteRow[]) => boolean
}

export const TODO_TASK: string = 'Open Microsoft To Do at https://to-do.office.com and list every task in each of my lists, with its list name, due date, notes, whether it is important and whether it is done.'

export const EMAIL_TASK: string = 'Search my email from the last two weeks for things I need to do, such as bills, appointments and replies I promised, and list each one as a task, with its due date where there is one.'

export function TransferView(props: TransferViewProps): JSX.Element {
  const [restoreStatus, setRestoreStatus] = useState<string | null>(null)

  const [backupNote, setBackupNote] = useState('')
  const handleBackup = async () => {
    setBackupNote('')
    const missing = await props.onExportJson()
    if (typeof missing === 'number' && missing > 0) setBackupNote('The backup has all your lists and tasks, but not the text of ' + (missing === 1 ? '1 document' : missing + ' documents') + ' of finished work, which could not be read. Connect to the internet and press Download backup again to include it.')
  }

  const handleRestore = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const success = props.onRestore(text)
      setRestoreStatus(success ? 'Backup restored.' : null)
    } catch {
      setRestoreStatus(null)
    } finally {
      // Reset the input to allow selecting the same file again
      event.target.value = ''
    }
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Import and export</h1>
      
      <section aria-labelledby="backup-title">
        <h2 id="backup-title">Back up</h2>
        <p>Download a copy of all your lists and tasks. Keep it somewhere safe: you can restore it, or merge it with Planner on another device.</p>
        <div className="choices">
          <button type="button" onClick={() => { void handleBackup() }}>Download backup</button>
          <button type="button" onClick={props.onExportCsv}>Download spreadsheet (CSV)</button>
        </div>
        {backupNote !== '' && <p role="alert">{backupNote}</p>}
      </section>
      
      <section aria-labelledby="schema-title">
        <h2 id="schema-title">For AI assistants and other apps</h2>
        <p>This app's backup file follows a published format, so an AI assistant or another app can write a file that this app restores. Give it this link:</p>
        <p><a href={siteUrl('schemas/planner.schema.json')} target="_blank" rel="noreferrer">The file format (JSON Schema)</a></p>
      </section>
      
      <section aria-labelledby="restore-title">
        <h2 id="restore-title">Restore a backup</h2>
        <p>Everything in the backup comes back as it was when you made it, including tasks you have deleted since. Tasks you added after the backup are kept.</p>
        <label htmlFor="restore-file">Choose a backup file</label>
        <input 
          id="restore-file" 
          type="file" 
          accept=".json,application/json" 
          onChange={handleRestore} 
        />
        {restoreStatus && <p role="status">{restoreStatus}</p>}
      </section>
      
      <PasteImport defaultList={props.defaultList} onImport={props.onImport} />
      
      <section aria-labelledby="claude-title">
        <h2 id="claude-title">Ask Claude to bring tasks in</h2>
        <p>Claude can read places this app cannot, such as Microsoft To Do or your email, and paste what it finds into the box above. Use Claude with Claude in Chrome turned on.</p>
        <ul className="ask-claude">
          <li><a href={claudeUrl(importPrompt(TODO_TASK, props.appUrl + '#/planner/transfer', props.appUrl + '#/planner/for-ai'))} target="_blank" rel="noreferrer">Ask Claude to import from Microsoft To Do</a></li>
          <li><a href={claudeUrl(importPrompt(EMAIL_TASK, props.appUrl + '#/planner/transfer', props.appUrl + '#/planner/for-ai'))} target="_blank" rel="noreferrer">Ask Claude to find tasks in my email</a></li>
        </ul>
      </section>
    </section>
  )
}
