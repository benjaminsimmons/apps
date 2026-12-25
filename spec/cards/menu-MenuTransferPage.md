# menu MenuTransferPage.tsx

**File:** `src/menu/MenuTransferPage.tsx`
**Tests:** `tests/menu-MenuTransferPage.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/AskAiPanel.tsx`, `src/shared/aiAnswer.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/menu/types.ts`, `src/menu/actions.ts`, `src/menu/aiContext.ts`, `src/menu/transfer.ts`, `src/menu/MenuTransferView.tsx`

## Purpose
Menu planner's Import and export page: it joins `MenuTransferView` and the Ask an AI panel to the data and the actions.

## Interface
```ts
export interface MenuTransferPageProps {
  data: MenuData
  /** The local day, used in the backup's file name. */
  today: string
  actions: MenuActions
  message: string
  geminiKey: string
  fetchFn: FetchLike
}

export function MenuTransferPage(props: MenuTransferPageProps): JSX.Element
```

## Rules
- **backup**: Download backup saves `exportJson(data)` as `'menu-backup-' + today + '.json'`. `today` is the local day given in the props, never `new Date()`, which gives the wrong day early or late in the day.
- **no-key**: with no Gemini key, `askGemini` is undefined and the panel only offers the text to copy.
- **apply-undo**: applying Gemini's answer keeps what Undo needs in `answerUndo`, and Undo works once.

## Out of scope
The wording and the boxes, which are in `MenuTransferView.tsx` and `AskAiPanel.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState } from 'react'
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { AskAiPanel } from '../shared/AskAiPanel.tsx'
import { canParse } from '../shared/aiAnswer.ts'
import { downloadText } from '../shared/download.ts'
import { askGemini } from '../shared/gemini.ts'
import type { MenuData } from './types.ts'
import type { MenuActions, MenuAnswerUndo } from './actions.ts'
import { menuContext } from './aiContext.ts'
import { exportJson, parseJson } from './transfer.ts'
import { MenuTransferView } from './MenuTransferView.tsx'

export interface MenuTransferPageProps {
  data: MenuData
  /** The local day, used in the backup's file name. */
  today: string
  actions: MenuActions
  message: string
  geminiKey: string
  fetchFn: FetchLike
}

/** Menu planner's Import and export page, with Ask an AI inside it. */
export function MenuTransferPage(props: MenuTransferPageProps): JSX.Element {
  const { data, today, actions, geminiKey } = props
  const [answerUndo, setAnswerUndo] = useState<MenuAnswerUndo | null>(null)
  const apply = (text: string): number | null => {
    const result = actions.applyAnswer(text)
    if (result === null) return null
    setAnswerUndo(result.undo)
    return result.count
  }
  const undo = (): boolean => {
    if (answerUndo === null || !actions.undoAnswer(answerUndo)) return false
    setAnswerUndo(null)
    return true
  }
  return (
    <MenuTransferView
      onExport={() => downloadText(document, 'menu-backup-' + today + '.json', exportJson(data), 'application/json')}
      onRestore={actions.restore} message={props.message}
      aiPanel={<AskAiPanel appName="Menu planner" schemaUrl={new URL('schemas/menu.schema.json', document.baseURI).href}
        task="change-data" current={data} context={menuContext(data)}
        askGemini={geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, geminiKey, prompt)}
        isFile={canParse(parseJson)} today={today} onApply={apply} onUndo={undo}
        pages={data.pages} onSavePage={actions.savePage} onRenamePage={actions.renamePage} onDeletePage={actions.deletePage} />} />
  )
}
```
