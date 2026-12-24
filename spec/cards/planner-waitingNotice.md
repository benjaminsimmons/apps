# planner waitingNotice.ts

**File:** `src/planner/waitingNotice.ts`
**Tests:** `tests/planner-waitingNotice.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/waiting.ts`, `src/planner/workWaiting.ts`, `src/planner/codingSetting.ts`

## Purpose
A notification, and a count on the app icon, when something new waits for the person ("Planner: notify me when something new is waiting for me, while Planner is open"), while Planner is open. Only the browser's own notifications: nothing is sent from elsewhere.

## Interface
```ts
import type { PlannerData } from './types.ts'
export interface NoticeEnv { permission: () => NotificationPermission | 'unsupported', notify: (title: string, body: string) => void, badge: (count: number) => void }
export interface WaitingItem { key: string, label: string, title: string }
export function waitingItems(data: PlannerData): WaitingItem[]
export function newlyWaiting(seen: Set<string>, data: PlannerData): WaitingItem[]
export function noticeText(items: WaitingItem[]): { title: string, body: string }
export const browserNotice: NoticeEnv
export function useWaitingNotice(data: PlannerData, loaded: boolean, env?: NoticeEnv): void
```

## Rules
- **items**: as Waiting for you lists them: with Coding with AI on, each work order waiting for an answer (`Cards to approve` or `Build to review`, keyed by task, document type and round), then the older plans to approve and builds to check, each task once.
- **text**: title `Waiting for you in Planner`; the body names one item as `<label>: <title>`, or more as `<n> new: ` and the items joined by `; `.
- **when**: nothing until Planner has loaded; what waits at load is not new. After that, one notification for the items not seen before, only when the browser's permission is `granted`; the badge is set to the number waiting after every change, cleared at none.

## Out of scope
Asking for permission (`WaitingNoticeSetting.tsx`); notifications with Planner closed.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useEffect, useRef } from 'react'
import type { PlannerData } from './types.ts'
import { WAITING, waitingTasks, waitingText } from './waiting.ts'
import { workWaiting } from './workWaiting.ts'
import { codingOn } from './codingSetting.ts'

/** What the notice needs from the browser, so tests can stand in for it. */
export interface NoticeEnv {
  permission: () => NotificationPermission | 'unsupported'
  notify: (title: string, body: string) => void
  badge: (count: number) => void
}

/** One thing waiting for the person: `key` changes when a new round of a work order's document arrives. */
export interface WaitingItem { key: string, label: string, title: string }

const WORK_LABEL: Record<string, string> = { cards: 'Cards to approve', 'build review': 'Build to review' }

/** Everything Waiting for you lists, as there: work orders first (with Coding with AI on), then plans to approve and
 * builds to check, each task once. */
export function waitingItems(data: PlannerData): WaitingItem[] {
  const work = codingOn(data) ? workWaiting(data) : []
  const inWork = new Set(work.map((w) => w.task.id))
  const all = waitingTasks(data)
  return [
    ...work.map(({ task, doc }) => ({ key: task.id + ':' + doc.type + ':' + doc.round, label: WORK_LABEL[doc.type] ?? 'To review', title: task.title })),
    ...WAITING.flatMap(([kind]) => all[kind]).filter((t) => !inWork.has(t.id))
      .map((t) => ({ key: t.id + ':' + (t.waiting ?? ''), label: waitingText(t), title: t.title })),
  ]
}

/** The items waiting now that are not in `seen`. */
export function newlyWaiting(seen: Set<string>, data: PlannerData): WaitingItem[] {
  return waitingItems(data).filter((i) => !seen.has(i.key))
}

/** The notification for newly waiting items: one is named with what it waits for, more are counted first. */
export function noticeText(items: WaitingItem[]): { title: string, body: string } {
  const named = items.map((i) => i.label + ': ' + i.title).join('; ')
  return { title: 'Waiting for you in Planner', body: items.length === 1 ? named : items.length + ' new: ' + named }
}

/** This browser's notifications and app badge, where it has them. */
export const browserNotice: NoticeEnv = {
  permission: () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission),
  notify: (title, body) => { new Notification(title, { body, tag: 'planner-waiting' }) },
  badge: (count) => {
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>, clearAppBadge?: () => Promise<void> }
    void (count > 0 ? nav.setAppBadge?.(count) : nav.clearAppBadge?.())?.catch(() => undefined)
  },
}

/** After Planner has loaded, notifies once for each item that starts waiting for the person (only when they have
 * allowed notifications), and keeps the app icon's badge at the number waiting. What was waiting at load is not new. */
export function useWaitingNotice(data: PlannerData, loaded: boolean, env: NoticeEnv = browserNotice): void {
  const seen = useRef<Set<string> | null>(null)
  useEffect(() => {
    if (!loaded) return
    const now = waitingItems(data)
    if (seen.current !== null) {
      const fresh = now.filter((i) => !seen.current?.has(i.key))
      if (fresh.length > 0 && env.permission() === 'granted') {
        const { title, body } = noticeText(fresh)
        env.notify(title, body)
      }
    }
    seen.current = new Set(now.map((i) => i.key))
    env.badge(now.length)
  }, [data, loaded, env])
}
```
