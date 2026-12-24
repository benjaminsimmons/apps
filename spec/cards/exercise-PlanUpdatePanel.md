# exercise PlanUpdatePanel.tsx

**File:** `src/exercise/PlanUpdatePanel.tsx`
**Tests:** `tests/exercise-PlanUpdatePanel.test.tsx`
**Depends on:** `src/shared/dates.ts`, `src/shared/ReviewChoose.tsx`, `src/exercise/types.ts`, `src/exercise/planItems.ts`, `src/exercise/draft.ts`, `src/exercise/planUpdate.ts`, `src/exercise/planVersion.ts`, `src/exercise/PlanUpdateAsk.tsx`

## Purpose
"Update with an AI" on a plan's page: a closed box that asks another AI to update the plan, shows the answer day
by day to choose from, and hands the chosen days on to be saved as a new version of the plan.

## Interface
```ts
import type { JSX } from 'react'
import type { DateString } from '../shared/dates.ts'
import type { ExerciseData, Plan } from './types.ts'
import type { PlanDraft } from './draft.ts'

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

export function PlanUpdatePanel(props: PlanUpdatePanelProps): JSX.Element
```

## Rules
- **closed-box**: everything is inside one `<details className="list-tools plan-update">`, closed when it first shows, whose `<summary>` reads `Update with an AI`. No `open` attribute, and never the class `draft-plan`.
- **ask**: until an answer has been read, it shows `PlanUpdateAsk` with:
  - `prompt={(request) => updatePrompt(data, plan, request, props.schemaUrl, props.today)}`;
  - `askGemini={props.askGemini}`;
  - an `onAnswer` that calls `readUpdate(text, data, plan)`. When that gives null, `onAnswer` returns `UPDATE_NOTHING`. Otherwise it keeps the answer's items, its `skipped` count and the source, and returns null.
- **day-by-day-review**: once an answer is kept, it shows `ReviewChoose` (from `../shared/ReviewChoose.tsx`) with `source` the answer's source and `rows={dayRows(data, plan, items)}`, in place of `PlanUpdateAsk`. Before it, when `skipped` is above 0, a `<p className="hint">` reads `1 suggestion was left out because it did not fit your exercises.` for 1, or `<n> suggestions were left out because they did not fit your exercises.` for more.
- **version-preservation**: `ReviewChoose`'s `onImport(days)` calls `versionDraft(data, plan, items, days)`.
  - When that gives null, it shows `PLAN_EMPTY` (from `./planItems.ts`) in a `<p role="alert" className="message">` above the review and saves nothing.
  - Otherwise it calls `props.onSave(draft)`. When that gives true, the kept answer is cleared and the asking box shows again.
  - The plan itself is never changed here.
- **cancel**: `ReviewChoose`'s `onCancel` clears the kept answer and any alert, and the asking box shows again.

## Shape
```tsx
export function PlanUpdatePanel(props: PlanUpdatePanelProps): JSX.Element {
  const { data, plan } = props
  const [answer, setAnswer] = useState<{ items: ItemInput[]; skipped: number; source: string } | null>(null)
  const [problem, setProblem] = useState('')
  const read = (text: string, source: string): string | null => { /* readUpdate; UPDATE_NOTHING or keep it and null */ }
  const choose = (days: string[]) => { /* versionDraft; PLAN_EMPTY or onSave */ }
  return (
    <details className="list-tools plan-update">
      <summary>Update with an AI</summary>
      {answer === null ? (
        <PlanUpdateAsk prompt={(request) => updatePrompt(data, plan, request, props.schemaUrl, props.today)} askGemini={props.askGemini} onAnswer={read} />
      ) : (
        <>
          {/* the skipped hint, when skipped > 0 */}
          {/* the PLAN_EMPTY alert, when there is one */}
          <ReviewChoose source={answer.source} rows={dayRows(data, plan, answer.items)} onImport={choose} onCancel={() => { setProblem(''); setAnswer(null) }} />
        </>
      )}
    </details>
  )
}
```

## Out of scope
Making the new plan and taking the old one off the Today page (the page does that in `onSave`), the wording of
the review (`ReviewChoose`), sending the prompt (`PlanUpdateAsk`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
