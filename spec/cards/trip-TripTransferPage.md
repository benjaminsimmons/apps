# trip TripTransferPage.tsx

**File:** `src/trip/TripTransferPage.tsx`
**Tests:** `tests/trip-TripTransferPage.test.tsx`
**Depends on:** `src/trip/types.ts`, `src/trip/actions.ts`, `src/shared/driveStore.ts`, `src/shared/AskAiPanel.tsx`, `src/shared/aiAnswer.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/trip/aiContext.ts`, `src/trip/transfer.ts`, `src/trip/TripTransferView.tsx`

## Purpose
Trip planner's Import and export page: it joins `TripTransferView` and the Ask an AI panel to the data and the actions.

## Interface
```ts
export interface TripTransferPageProps {
  data: TripData
  /** The local day, used in the backup's file name. */
  today: string
  actions: TripActions
  message: string
  geminiKey: string
  fetchFn: FetchLike
}

export function TripTransferPage(props: TripTransferPageProps): JSX.Element
```

## Rules
- **backup**: Download backup saves `exportJson(data)` as `'trip-backup-' + today + '.json'`. `today` is the local day given in the props, never `new Date()`, which gives the wrong day early or late in the day.
- **stay**: restoring and importing stay on this page, so its message is seen.
- **no-key**: with no Gemini key, `askGemini` is undefined and the panel only offers the text to copy.
- **apply-undo**: applying Gemini's answer keeps what Undo needs in `answerUndo`, and Undo works once.

## Out of scope
The wording and the boxes, which are in `TripTransferView.tsx` and `AskAiPanel.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState } from 'react'
import type { JSX } from 'react'
import type { TripData } from './types.ts'
import type { TripActions, TripAnswerUndo } from './actions.ts'
import type { FetchLike } from '../shared/driveStore.ts'
import { AskAiPanel } from '../shared/AskAiPanel.tsx'
import { canParse } from '../shared/aiAnswer.ts'
import { downloadText } from '../shared/download.ts'
import { askGemini } from '../shared/gemini.ts'
import { tripContext } from './aiContext.ts'
import { exportJson, parseJson } from './transfer.ts'
import { TripTransferView } from './TripTransferView.tsx'

export interface TripTransferPageProps {
  data: TripData
  /** The local day, used in the backup's file name. */
  today: string
  actions: TripActions
  message: string
  geminiKey: string
  fetchFn: FetchLike
}

/** Trip planner's Import and export page, with Ask an AI inside it. */
export function TripTransferPage(props: TripTransferPageProps): JSX.Element {
  const { data, today, actions, geminiKey } = props
  const [answerUndo, setAnswerUndo] = useState<TripAnswerUndo | null>(null)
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
    <TripTransferView
      onExport={() => downloadText(document, 'trip-backup-' + today + '.json', exportJson(data), 'application/json')}
      onRestore={actions.restore} onImport={actions.importTrip} message={props.message}
      aiPanel={<AskAiPanel appName="Trip planner" schemaUrl={new URL('schemas/trip.schema.json', document.baseURI).href}
        task="change-data" current={data} context={tripContext(data)}
        askGemini={geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, geminiKey, prompt)}
        isFile={canParse(parseJson)} today={today} onApply={apply} onUndo={undo}
        pages={data.pages} onSavePage={actions.savePage} onRenamePage={actions.renamePage} onDeletePage={actions.deletePage} />} />
  )
}
```
