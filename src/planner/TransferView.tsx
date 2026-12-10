import type { JSX } from 'react'
import type { PasteRow } from './paste.ts'
import { PasteImport } from './PasteImport.tsx'
import { claudeUrl, importPrompt } from '../shared/askClaude.ts'

export interface TransferViewProps {
  appUrl: string
  defaultList: string
  onExportJson: () => void
  onExportCsv: () => void
  onRestore: (backupText: string) => void
  onImport: (rows: PasteRow[]) => boolean
}

export const TODO_TASK: string = 'Open Microsoft To Do at https://to-do.office.com and list every task in each of my lists, with its list name, due date, notes, whether it is important and whether it is done.'

export const EMAIL_TASK: string = 'Search my email from the last two weeks for things I need to do, such as bills, appointments and replies I promised, and list each one as a task, with its due date where there is one.'

export function TransferView(props: TransferViewProps): JSX.Element {
  const handleRestoreChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      file.text().then(props.onRestore)
    }
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Import and export</h1>
      
      <section aria-labelledby="backup-title">
        <h2 id="backup-title">Back up</h2>
        <p>Download a copy of all your lists and tasks. Keep it somewhere safe: you can restore it, or merge it with Planner on another device.</p>
        <button type="button" onClick={props.onExportJson}>Download backup</button>
        <button type="button" onClick={props.onExportCsv}>Download spreadsheet (CSV)</button>
      </section>
      
      <section aria-labelledby="restore-title">
        <h2 id="restore-title">Restore or merge a backup</h2>
        <p>Tasks in the backup are merged with the ones here. Where both have the same task, the one changed most recently is kept.</p>
        <label htmlFor="restore-file">Choose a backup file</label>
        <input 
          id="restore-file" 
          type="file" 
          accept=".json,application/json" 
          onChange={handleRestoreChange} 
        />
      </section>
      
      <PasteImport defaultList={props.defaultList} onImport={props.onImport} />
      
      <section aria-labelledby="claude-title">
        <h2 id="claude-title">Ask Claude to bring tasks in</h2>
        <p>Claude can read places this app cannot, such as Microsoft To Do or your email, and paste what it finds into the box above. Use Claude with Claude in Chrome turned on.</p>
        <ul className="ask-claude">
          <li>
            <a 
              href={claudeUrl(importPrompt(TODO_TASK, props.appUrl + '#/planner/transfer', props.appUrl + '#/planner/for-ai'))} 
              target="_blank" 
              rel="noreferrer"
            >
              Ask Claude to import from Microsoft To Do
            </a>
          </li>
          <li>
            <a 
              href={claudeUrl(importPrompt(EMAIL_TASK, props.appUrl + '#/planner/transfer', props.appUrl + '#/planner/for-ai'))} 
              target="_blank" 
              rel="noreferrer"
            >
              Ask Claude to find tasks in my email
            </a>
          </li>
        </ul>
      </section>
    </section>
  )
}
