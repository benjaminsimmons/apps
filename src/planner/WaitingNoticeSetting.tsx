import { useState, type JSX } from 'react'

/** This browser's notification permission, asking for it, and a test notification, so tests can stand in for them.
 * `test` resolves to `shown`, or to what went wrong. */
export interface NoticePermission {
  current: () => NotificationPermission | 'unsupported'
  ask: () => Promise<NotificationPermission>
  test: () => Promise<string>
}

/** Shows one test notification and waits up to five seconds for the browser to say it was shown or failed. */
function testNotice(): Promise<string> {
  return new Promise((resolve) => {
    try {
      const n = new Notification('Test notification', { body: 'Notifications from Planner and App Builder work on this device.' })
      const timer = setTimeout(() => resolve('it gave no answer within 5 seconds'), 5000)
      n.onshow = () => { clearTimeout(timer); resolve('shown') }
      n.onerror = () => { clearTimeout(timer); resolve('it reported an error') }
    } catch (e) {
      resolve(e instanceof Error ? e.message : String(e))
    }
  })
}

export const browserPermission: NoticePermission = {
  current: () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission),
  ask: () => Notification.requestPermission(),
  test: testNotice,
}

export const NOTIFY = 'Notify me when something new is waiting'

const SHOWN = "The browser showed the test notification. If you did not see it, check this browser's notifications in the device's settings, and Focus or Do Not Disturb."

/** On Waiting for you, in Planner and in App Builder: switches on notifications for this browser ("Planner: notify me when something new is
 * waiting for me, while Planner is open"), and once on, sends a test one. The browser keeps the answer, so Planner stores nothing. */
export function WaitingNoticeSetting({ permission = browserPermission }: { permission?: NoticePermission }): JSX.Element {
  const [state, setState] = useState(permission.current())
  const [tested, setTested] = useState('')
  if (state === 'unsupported') return <p className="waiting-notice">This browser cannot show notifications.</p>
  if (state === 'granted') return (
    <div className="waiting-notice">
      <p>You are notified here when something new is waiting, while Planner or App Builder is open.</p>
      <p>
        <button type="button" className="secondary" onClick={() => { void permission.test().then((r) => setTested(r === 'shown' ? SHOWN : 'The browser could not show it: ' + r)) }}>Send a test notification</button>
      </p>
      {tested !== '' && <p role="status">{tested}</p>}
    </div>
  )
  if (state === 'denied') return <p className="waiting-notice">Notifications from Planner and App Builder are blocked in this browser's settings.</p>
  return (
    <p className="waiting-notice">
      <button type="button" className="secondary" onClick={() => { void permission.ask().then(setState) }}>{NOTIFY}</button>
      {' '}Only while Planner or App Builder is open.
    </p>
  )
}
