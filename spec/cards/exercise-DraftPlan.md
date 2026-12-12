# exercise DraftPlan.tsx

**File:** `src/exercise/DraftPlan.tsx`
**Tests:** `tests/exercise-DraftPlan.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/planItems.ts`, `src/exercise/draft.ts`

## Purpose
The optional Gemini box: the user types what they would like ("three short sessions a week, nothing on the
floor"), Gemini drafts a plan from their own exercises, and the draft is shown to check before anything is saved.
On the Plans page it makes a new plan; on a plan's page it changes that plan. Without a key it says how to get one.

## Interface
```ts
import type { JSX } from 'react'
import type { ItemInput } from './planItems.ts'
import type { PlanDraft } from './draft.ts'

export interface DraftPlanProps {
  /** Asks Gemini. Null when there is no Gemini key. Rejects with a message to show. */
  draft: ((text: string) => Promise<PlanDraft>) | null
  /** True on a plan's page (the draft replaces that plan's exercises); false on the Plans page (it makes a new plan). */
  adjusting: boolean
  /** One draft line, for example `Chair squat: 2 sets of 10 reps` (`itemText`). */
  describe: (item: ItemInput) => string
  /** True when the draft was saved. */
  onSave: (draft: PlanDraft) => boolean
}

export const DRAFT_NO_KEY = 'To draft a plan with Gemini, add your own Gemini key in Settings. Without a key, build the plan by hand.'
export const WRITE_FIRST = 'Write what you would like first.'
export const DRAFT_CAUTION = 'Gemini can make mistakes, and this app gives no medical advice. Check with your doctor before starting a new exercise routine.'

export function DraftPlan(props: DraftPlanProps): JSX.Element
```

## Rules
- **details**: a `<details className="draft-plan">` with `<summary>` reading `Draft a plan with Gemini`, or `Change this plan with Gemini` when `adjusting`; then `<p className="hint">` reading `DRAFT_CAUTION`.
- **box**: then a `<div className="field">` with a visible `<label htmlFor="draft-text">` reading `What would you like?` and `<textarea id="draft-text" rows={3}>`.
- **no-key**: when `draft` is null, a `<p>` reading `DRAFT_NO_KEY` follows the box, and there is no button.
- **ask**: otherwise a `type="button"` button with `className="secondary"` reading `Ask Gemini`, or `Asking…` and `disabled` while waiting. With only spaces in the box it shows `WRITE_FIRST`; otherwise it calls `draft(text)` and shows the result; when the promise rejects, it shows the error's message instead (`e instanceof Error ? e.message : String(e)`).
- **status**: a message shows as one `<p role="status">` after the button, only when there is one; typing in the box clears it.
- **result**: a draft shows in `<div className="draft-result">`: `<h2>` with its name, `<ul className="draft-items">` with one `<li>` per item reading `WEEKDAY_LABELS[item.day] + ': ' + describe(item)`, then, only when `skipped` is above 0, `<p className="hint">` reading `1 suggestion was left out because it did not fit your exercises.` or `n suggestions were left out because they did not fit your exercises.`, then `<p>` reading `Nothing is saved until you press the button below.`, then `<div className="choices">` with a `type="button"` button `Save as a new plan` (or `Use these changes` when `adjusting`) and a `secondary` `type="button"` button `Discard` that removes the draft.
- **save**: the save button calls `onSave(draft)`; when that returns true the draft is removed and the status reads `Plan saved.` (or `Plan changed.` when `adjusting`); when it returns false the draft stays (the page shows why).

## Shape
```tsx
import { useState, type JSX } from 'react'
import { WEEKDAY_LABELS } from './types.ts'
import type { ItemInput } from './planItems.ts'
import type { PlanDraft } from './draft.ts'

const [text, setText] = useState('')
const [asking, setAsking] = useState(false)
const [status, setStatus] = useState('')
const [result, setResult] = useState<PlanDraft | null>(null)
const ask = async () => {
  if (props.draft === null) return
  if (text.trim() === '') { setStatus(WRITE_FIRST); return }
  setAsking(true)
  setStatus('')
  setResult(null)
  try {
    setResult(await props.draft(text))
  } catch (e) {
    setStatus(e instanceof Error ? e.message : String(e))
  } finally {
    setAsking(false)
  }
}
const save = () => {
  if (result === null) return
  if (props.onSave(result)) { setResult(null); setStatus(props.adjusting ? 'Plan changed.' : 'Plan saved.') }
}
```

## Out of scope
Calling Gemini and checking its answer (the page does that through `draft`, with `draft.ts`).
