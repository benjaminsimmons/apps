import { useState } from 'react'
import type { JSX } from 'react'
import type { DateString } from '../shared/dates.ts'
import { ReviewChoose } from '../shared/ReviewChoose.tsx'
import type { ExerciseData, Plan } from './types.ts'
import { PLAN_EMPTY } from './planItems.ts'
import type { ItemInput } from './planItems.ts'
import type { PlanDraft } from './draft.ts'
import { UPDATE_NOTHING, readUpdate, updatePrompt } from './planUpdate.ts'
import { dayRows, versionDraft } from './planVersion.ts'
import { PlanUpdateAsk } from './PlanUpdateAsk.tsx'

export interface PlanUpdatePanelProps {
  data: ExerciseData
  plan: Plan
  /** The full address of the Exercise planner's file format. */
  schemaUrl: string
  /** Today, for the last four weeks of logs in the prompt. */
  today: DateString
  /** Sends a prompt to Gemini; null when there is no Gemini key. */
  askGemini: ((prompt: string) => Promise<string>) | null
  /** Saves the chosen days as a new plan beside the old one; true when it was saved. */
  onSave: (draft: PlanDraft) => boolean
}

function skippedText(skipped: number): string {
  return skipped === 1
    ? '1 suggestion was left out because it did not fit your exercises.'
    : `${skipped} suggestions were left out because they did not fit your exercises.`
}

export function PlanUpdatePanel(props: PlanUpdatePanelProps): JSX.Element {
  const { data, plan } = props
  const [answer, setAnswer] = useState<{ items: ItemInput[]; skipped: number; source: string } | null>(null)
  const [problem, setProblem] = useState('')

  const read = (text: string, source: string): string | null => {
    const found = readUpdate(text, data, plan)
    if (found === null) return UPDATE_NOTHING
    setProblem('')
    setAnswer({ items: found.items, skipped: found.skipped, source })
    return null
  }

  const choose = (days: string[]) => {
    if (answer === null) return
    const draft = versionDraft(data, plan, answer.items, days)
    if (draft === null) {
      setProblem(PLAN_EMPTY)
      return
    }
    if (props.onSave(draft)) {
      setProblem('')
      setAnswer(null)
    }
  }

  return (
    <details className="list-tools plan-update">
      <summary>Update with an AI</summary>
      {answer === null ? (
        <PlanUpdateAsk prompt={(request) => updatePrompt(data, plan, request, props.schemaUrl, props.today)} askGemini={props.askGemini} onAnswer={read} />
      ) : (
        <>
          {answer.skipped > 0 && <p className="hint">{skippedText(answer.skipped)}</p>}
          {problem !== '' && <p role="alert" className="message">{problem}</p>}
          <ReviewChoose source={answer.source} rows={dayRows(data, plan, answer.items)} onImport={choose} onCancel={() => { setProblem(''); setAnswer(null) }} />
        </>
      )}
    </details>
  )
}
