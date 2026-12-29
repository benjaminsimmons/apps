import { useState, type JSX } from 'react'

export interface DetailButtonsProps {
  /** True when a field differs from what is saved. */
  changed: boolean
  hasReminder: boolean
  onCancel: () => void
  onClose: () => void
  onReminder: () => void
  /** Opens Google Calendar with the reminder filled in. */
  onCalendar: () => void
  onDelete: () => void
}

/** The heading and buttons at the top of the Task details panel. Deleting asks first. */
export function DetailButtons({ changed, hasReminder, onCancel, onClose, onReminder, onCalendar, onDelete }: DetailButtonsProps): JSX.Element {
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
        {hasReminder && <button type="button" className="secondary" onClick={onCalendar}>Add to Google Calendar</button>}
        {hasReminder && <button type="button" className="secondary" onClick={onReminder}>Download reminder</button>}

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
