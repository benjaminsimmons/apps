# planner TransferView.tsx

**File:** `src/planner/TransferView.tsx`
**Tests:** `tests/planner-TransferView.test.tsx`
**Depends on:** `src/planner/paste.ts`, `src/planner/PasteImport.tsx`, `src/shared/askClaude.ts`

## Purpose
The "Import and export" page: download a backup or a spreadsheet, restore or merge a backup, paste tasks in,
and "Ask Claude" links that hand Claude a ready-made request for jobs this app cannot do itself, such as reading
Microsoft To Do or the person's email.

## Interface
```ts
import type { JSX } from 'react'
import type { PasteRow } from './paste.ts'

export interface TransferViewProps {
  appUrl: string
  defaultList: string
  onExportJson: () => void
  onExportCsv: () => void
  /** True when the backup was restored. */
  onRestore: (backupText: string) => boolean
  onImport: (rows: PasteRow[]) => boolean
}

export const TODO_TASK: string
export const EMAIL_TASK: string

export function TransferView(props: TransferViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Import and export`.
- **backup**: `<h2>` reading `Back up`, a `<p>` reading `Download a copy of all your lists and tasks. Keep it somewhere safe: you can restore it, or merge it with Planner on another device.`, and two `type="button"` buttons: `Download backup` (calls `onExportJson`) and `Download spreadsheet (CSV)` (calls `onExportCsv`).
- **restore**: `<h2>` reading `Restore a backup`, a `<p>` reading `Everything in the backup comes back as it was when you made it, including tasks you have deleted since. Tasks you added after the backup are kept.`, a visible `<label htmlFor="restore-file">` reading `Choose a backup file` and `<input id="restore-file" type="file" accept=".json,application/json">`. Choosing a file reads it with `file.text()` and calls `onRestore` with the text; when that returns true, a `<p role="status">` after the input reads `Backup restored.`, and when it returns false that line is not shown (the page shows the error). The input is then emptied (`event.target.value = ''`) so the same file can be chosen again.
- **paste**: then `<PasteImport defaultList={defaultList} onImport={onImport} />`.
- **ask-claude**: `<h2>` reading `Ask Claude to bring tasks in`, a `<p>` reading `Claude can read places this app cannot, such as Microsoft To Do or your email, and paste what it finds into the box above. Use Claude with Claude in Chrome turned on.`, and a `<ul className="ask-claude">` of two links, each with `target="_blank"` and `rel="noreferrer"`: `Ask Claude to import from Microsoft To Do` with `href` `claudeUrl(importPrompt(TODO_TASK, appUrl + '#/planner/transfer', appUrl + '#/planner/for-ai'))`, and `Ask Claude to find tasks in my email` with the same but `EMAIL_TASK`.
- **task-texts**: `TODO_TASK` is `'Open Microsoft To Do at https://to-do.office.com and list every task in each of my lists, with its list name, due date, notes, whether it is important and whether it is done.'` and `EMAIL_TASK` is `'Search my email from the last two weeks for things I need to do, such as bills, appointments and replies I promised, and list each one as a task, with its due date where there is one.'`
- **schema-link**: straight after the backup button(s) and before the `Restore a backup` heading, `<h2>` reading `For AI assistants and other apps`, a `<p>` reading `This app's backup file follows a published format, so an AI assistant or another app can write a file that this app restores. Give it this link:`, and a link reading `The file format (JSON Schema)` with `href` `import.meta.env.BASE_URL + 'schemas/planner.schema.json'`, `target="_blank"` and `rel="noreferrer"`.

## Out of scope
Making the files (the parent does that), checking the backup (the actions do that).
