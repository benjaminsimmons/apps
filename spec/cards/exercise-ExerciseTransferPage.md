# exercise ExerciseTransferPage.tsx

**File:** `src/exercise/ExerciseTransferPage.tsx`
**Tests:** `tests/exercise-ExerciseTransferPage.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/AskAiPanel.tsx`, `src/shared/aiAnswer.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/exercise/types.ts`, `src/exercise/actions.ts`, `src/exercise/aiContext.ts`, `src/exercise/transfer.ts`, `src/exercise/ExerciseTransferView.tsx`

## Purpose
Exercise planner's Import and export page: it joins `ExerciseTransferView` and the Ask an AI panel to the data and the actions.

## Interface
```ts
export interface ExerciseTransferPageProps {
  data: ExerciseData
  /** The local day, used in the backup's file name. */
  today: string
  actions: ExerciseActions
  message: string
  geminiKey: string
  fetchFn: FetchLike
}

export function ExerciseTransferPage(props: ExerciseTransferPageProps): JSX.Element
```

## Rules
- **backup**: Download backup saves `exportJson(data)` as `'exercise-backup-' + today + '.json'`. `today` is the local day given in the props, never `new Date()`, which gives the wrong day early or late in the day.
- **no-key**: with no Gemini key, `askGemini` is undefined and the panel only offers the text to copy. `onApply` and `onUndo` are undefined too.
- **apply-undo**: applying Gemini's answer keeps what Undo needs in `answerUndo`, and Undo works once.

## Out of scope
The wording and the boxes, which are in `ExerciseTransferView.tsx` and `AskAiPanel.tsx`.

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
import type { ExerciseData } from './types.ts'
import type { ExerciseActions, ExerciseAnswerUndo } from './actions.ts'
import { exerciseContext } from './aiContext.ts'
import { exportJson, parseJson } from './transfer.ts'
import { ExerciseTransferView } from './ExerciseTransferView.tsx'

export interface ExerciseTransferPageProps {
  data: ExerciseData
  /** The local day, used in the backup's file name. */
  today: string
  actions: ExerciseActions
  message: string
  geminiKey: string
  fetchFn: FetchLike
}

/** Exercise planner's Import and export page, with Ask an AI inside it. */
export function ExerciseTransferPage(props: ExerciseTransferPageProps): JSX.Element {
  const { data, today, actions, geminiKey } = props
  const [answerUndo, setAnswerUndo] = useState<ExerciseAnswerUndo | null>(null)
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
    <ExerciseTransferView
      onExport={() => downloadText(document, 'exercise-backup-' + today + '.json', exportJson(data), 'application/json')}
      onRestore={actions.restore} message={props.message}
      aiPanel={<AskAiPanel appName="Exercise planner" schemaUrl={new URL('schemas/exercise.schema.json', document.baseURI).href}
        task="change-data" current={data} context={exerciseContext(data, today)}
        askGemini={geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, geminiKey, prompt)}
        isFile={canParse(parseJson)} today={today} onApply={geminiKey === '' ? undefined : apply} onUndo={geminiKey === '' ? undefined : undo}
        pages={data.pages} onSavePage={actions.savePage} onRenamePage={actions.renamePage} onDeletePage={actions.deletePage} />} />
  )
}
```
