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
import { siteUrl } from '../shared/appAddress.ts'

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
      aiPanel={<AskAiPanel appName="Exercise planner" schemaUrl={siteUrl('schemas/exercise.schema.json')}
        task="change-data" current={data} context={exerciseContext(data, today)}
        askGemini={geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, geminiKey, prompt)}
        isFile={canParse(parseJson)} today={today} onApply={geminiKey === '' ? undefined : apply} onUndo={geminiKey === '' ? undefined : undo}
        pages={data.pages} onSavePage={actions.savePage} onRenamePage={actions.renamePage} onDeletePage={actions.deletePage} />} />
  )
}
