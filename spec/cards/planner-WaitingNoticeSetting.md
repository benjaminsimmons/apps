# planner WaitingNoticeSetting.tsx

**File:** `src/planner/WaitingNoticeSetting.tsx`
**Tests:** `tests/planner-WaitingNoticeSetting.test.tsx`
**Depends on:** nothing

## Purpose
On Waiting for you, the switch for Planner's notifications in this browser ("Planner: notify me when something new is waiting for me, while Planner is open"). The browser keeps the answer, so Planner stores nothing.

## Interface
```ts
import type { JSX } from 'react'
export interface NoticePermission { current: () => NotificationPermission | 'unsupported', ask: () => Promise<NotificationPermission> }
export const browserPermission: NoticePermission
export const NOTIFY: string
export function WaitingNoticeSetting(props: { permission?: NoticePermission }): JSX.Element
```

## Rules
- **ask**: with permission `default`, a button `Notify me when something new is waiting` and `Only while Planner is open.`; pressing it asks the browser once and shows the answer.
- **answered**: `granted` says `Planner notifies you here when something new is waiting, while Planner is open.`; `denied` says `Notifications from Planner are blocked in this browser's settings.`; with no notifications, `This browser cannot show Planner's notifications.`, none with a button.

## Out of scope
Showing the notifications (`waitingNotice.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'

/** This browser's notification permission, and asking for it, so tests can stand in for them. */
export interface NoticePermission {
  current: () => NotificationPermission | 'unsupported'
  ask: () => Promise<NotificationPermission>
}

export const browserPermission: NoticePermission = {
  current: () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission),
  ask: () => Notification.requestPermission(),
}

export const NOTIFY = 'Notify me when something new is waiting'

/** On Waiting for you: switches on Planner's notifications for this browser ("Planner: notify me when something new is
 * waiting for me, while Planner is open"). The browser keeps the answer, so Planner stores nothing. */
export function WaitingNoticeSetting({ permission = browserPermission }: { permission?: NoticePermission }): JSX.Element {
  const [state, setState] = useState(permission.current())
  if (state === 'unsupported') return <p className="waiting-notice">This browser cannot show Planner's notifications.</p>
  if (state === 'granted') return <p className="waiting-notice">Planner notifies you here when something new is waiting, while Planner is open.</p>
  if (state === 'denied') return <p className="waiting-notice">Notifications from Planner are blocked in this browser's settings.</p>
  return (
    <p className="waiting-notice">
      <button type="button" className="secondary" onClick={() => { void permission.ask().then(setState) }}>{NOTIFY}</button>
      {' '}Only while Planner is open.
    </p>
  )
}
```
