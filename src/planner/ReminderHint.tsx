import { useState, type JSX } from 'react'
import { browserPermission, type NoticePermission } from './WaitingNoticeSetting.tsx'

/** Under a task's reminder: when Planner alerts, and a button to allow notifications while the browser has not been asked. */
export function ReminderHint({ permission = browserPermission }: { permission?: Pick<NoticePermission, 'current' | 'ask'> }): JSX.Element {
  const [state, setState] = useState(permission.current())
  return (
    <div className="hint">
      <p>Planner alerts you then if it is open. To be alerted while it is closed, add the reminder to your calendar at the top.</p>
      {state === 'default' && <button type="button" className="secondary" onClick={() => { void permission.ask().then(setState) }}>Alert me on this device as well</button>}
    </div>
  )
}
