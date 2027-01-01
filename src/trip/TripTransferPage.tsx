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
import { siteUrl } from '../shared/appAddress.ts'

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
      aiPanel={<AskAiPanel appName="Trip planner" schemaUrl={siteUrl('schemas/trip.schema.json')}
        task="change-data" current={data} context={tripContext(data)}
        askGemini={geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, geminiKey, prompt)}
        isFile={canParse(parseJson)} today={today} onApply={apply} onUndo={undo}
        pages={data.pages} onSavePage={actions.savePage} onRenamePage={actions.renamePage} onDeletePage={actions.deletePage} />} />
  )
}
