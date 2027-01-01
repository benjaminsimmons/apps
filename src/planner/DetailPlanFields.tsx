import type { JSX } from 'react'
import type { FocusPlan } from './types.ts'
import { useAppName } from './appParts.ts'
import { SIZES } from './estimates.ts'
import type { DetailFieldsProps } from './detailDraft.ts'

export interface DetailPlanFieldsProps extends DetailFieldsProps {
  plans: FocusPlan[]
}

/** The Priority, Focus plan, Size and Tokens fields of the Task details panel, shown with the extra features on. */
export function DetailPlanFields({ draft, set, show, plans }: DetailPlanFieldsProps): JSX.Element {
  const sprints = useAppName() === 'builder'
  return (
    <>
      {show('priority') && (
        <>
          <label htmlFor="detail-priority">Priority</label>
          <select
            id="detail-priority"
            value={draft.priority}
            onChange={(e) => set({ priority: e.target.value as '' | 'high' | 'medium' | 'low' })}
          >
            <option value="">No priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </>
      )}

      {show('focus') && (
        <>
          <label htmlFor="detail-focus">{sprints ? 'Sprint' : 'Focus plan'}</label>
          <select
            id="detail-focus"
            value={draft.focusId}
            onChange={(e) => set({ focusId: e.target.value })}
          >
            <option value="">{sprints ? 'Not in a sprint' : 'Not in a Focus plan'}</option>
            {plans
              .filter(plan => !plan.finished && !plan.deleted)
              .map(plan => (
                <option key={plan.id} value={plan.id}>{plan.name}</option>
              ))}
          </select>
        </>
      )}

      {show('size') && (
        <>
          <label htmlFor="detail-estimate">Size</label>
          <select
            id="detail-estimate"
            value={draft.estimate}
            onChange={(e) => set({ estimate: e.target.value as '' | 'H' | 'M' | 'L' })}
          >
            <option value="">Not sized</option>
            {SIZES.map(size => (
              <option key={size.size} value={size.size}>{size.label}</option>
            ))}
          </select>
        </>
      )}

      {show('tokens') && (
        <>
          <label htmlFor="detail-tokens">Tokens (estimate)</label>
          <input
            id="detail-tokens"
            type="text"
            inputMode="decimal"
            value={draft.tokens}
            onChange={(e) => set({ tokens: e.target.value })}
          />

          <label htmlFor="detail-tokens-actual">Tokens (actual)</label>
          <input
            id="detail-tokens-actual"
            type="text"
            inputMode="decimal"
            value={draft.tokensActual}
            onChange={(e) => set({ tokensActual: e.target.value })}
          />
        </>
      )}
    </>
  )
}
