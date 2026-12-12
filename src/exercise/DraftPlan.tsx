import { useState, type JSX } from 'react'
import { WEEKDAY_LABELS } from './types.ts'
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

export function DraftPlan(props: DraftPlanProps): JSX.Element {
  const [text, setText] = useState('')
  const [asking, setAsking] = useState(false)
  const [status, setStatus] = useState('')
  const [result, setResult] = useState<PlanDraft | null>(null)
  
  const ask = async () => {
    if (props.draft === null) return
    if (text.trim() === '') { 
      setStatus(WRITE_FIRST); 
      return 
    }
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
    if (props.onSave(result)) { 
      setResult(null); 
      setStatus(props.adjusting ? 'Plan changed.' : 'Plan saved.') 
    }
  }
  
  const summaryText = props.adjusting ? 'Change this plan with Gemini' : 'Draft a plan with Gemini'
  const saveButtonText = props.adjusting ? 'Use these changes' : 'Save as a new plan'
  
  return (
    <details className="draft-plan">
      <summary>{summaryText}</summary>
      <p className="hint">{DRAFT_CAUTION}</p>
      
      <div className="field">
        <label htmlFor="draft-text">What would you like?</label>
        <textarea 
          id="draft-text" 
          rows={3} 
          value={text}
          onChange={(e) => { setText(e.target.value); setStatus('') }}
        />
      </div>
      
      {props.draft === null ? (
        <p>{DRAFT_NO_KEY}</p>
      ) : (
        <>
          <button 
            type="button" 
            className="secondary"
            onClick={ask}
            disabled={asking}
          >
            {asking ? 'Asking…' : 'Ask Gemini'}
          </button>
          
          {status && <p role="status">{status}</p>}
          
          {result && (
            <div className="draft-result">
              <h2>{result.name}</h2>
              <ul className="draft-items">
                {result.items.map((item, i) => (
                  <li key={i}>
                    {WEEKDAY_LABELS[item.day] + ': ' + props.describe(item)}
                  </li>
                ))}
              </ul>
              
              {result.skipped > 0 && (
                <p className="hint">
                  {result.skipped === 1 
                    ? '1 suggestion was left out because it did not fit your exercises.' 
                    : `${result.skipped} suggestions were left out because they did not fit your exercises.`}
                </p>
              )}
              
              <p>Nothing is saved until you press the button below.</p>
              
              <div className="choices">
                <button type="button" onClick={save}>{saveButtonText}</button>
                <button 
                  type="button" 
                  className="secondary"
                  onClick={() => setResult(null)}
                >
                  Discard
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </details>
  )
}
