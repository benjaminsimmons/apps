# planner DetailButtons.tsx

**File:** `src/planner/DetailButtons.tsx`
**Tests:** `tests/planner-DetailButtons.test.tsx`
**Depends on:** nothing

## Purpose
The heading and buttons at the top of the Task details panel.

## Interface
```ts
export interface DetailButtonsProps {
  /** True when a field differs from what is saved. */
  changed: boolean
  hasReminder: boolean
  onCancel: () => void
  onClose: () => void
  onReminder: () => void
  onDelete: () => void
}
export function DetailButtons({ changed, hasReminder, onCancel, onClose, onReminder, onDelete }: DetailButtonsProps): JSX.Element
```

## Rules
- **top**: a `<div className="detail-top">` holds only `detail-head` (the `<h2 id="detail-title">` and `head-buttons`) and `detail-buttons`, so Close stays in reach on a phone.
- **cancel**: `Cancel changes` shows only when `changed`. `Download reminder` shows only when `hasReminder`.
- **delete-confirm**: `Delete task` does not delete at once. It is replaced by a `<p>` reading `Delete this task? This cannot be undone.`, a `type="button"` button `Yes, delete this task` with `className="danger"` that calls `onDelete`, and a `type="button"` button `Keep it` with `className="secondary"` that brings `Delete task` back.

## Out of scope
Saving, which is in `DetailPanel.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'

export interface DetailButtonsProps {
  /** True when a field differs from what is saved. */
  changed: boolean
  hasReminder: boolean
  onCancel: () => void
  onClose: () => void
  onReminder: () => void
  onDelete: () => void
}

/** The heading and buttons at the top of the Task details panel. Deleting asks first. */
export function DetailButtons({ changed, hasReminder, onCancel, onClose, onReminder, onDelete }: DetailButtonsProps): JSX.Element {
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="detail-top">
      <div className="detail-head">
        <h2 id="detail-title">Task details</h2>
        <div className="head-buttons">
          {changed && <button type="button" className="secondary" onClick={onCancel}>Cancel changes</button>}
          <button type="button" className="secondary" onClick={onClose}>Close</button>
        </div>
      </div>

      <div className="detail-buttons">
        {hasReminder && (
          <button
            type="button"
            className="secondary"
            onClick={onReminder}
          >
            Download reminder
          </button>
        )}

        {confirming ? (
          <>
            <p>Delete this task? This cannot be undone.</p>
            <button
              type="button"
              className="danger"
              onClick={onDelete}
            >
              Yes, delete this task
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => setConfirming(false)}
            >
              Keep it
            </button>
          </>
        ) : (
          <button
            type="button"
            className="danger"
            onClick={() => setConfirming(true)}
          >
            Delete task
          </button>
        )}
      </div>
    </div>
  )
}
```
