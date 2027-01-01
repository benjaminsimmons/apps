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
import { siteUrl } from '../shared/appAddress.ts'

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
      aiPanel={<AskAiPanel appName="Menu planner" schemaUrl={siteUrl('schemas/menu.schema.json')}
        task="change-data" current={data} context={menuContext(data)}
        askGemini={geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, geminiKey, prompt)}
        isFile={canParse(parseJson)} today={today} onApply={apply} onUndo={undo}
        pages={data.pages} onSavePage={actions.savePage} onRenamePage={actions.renamePage} onDeletePage={actions.deletePage} />} />
  )
}
