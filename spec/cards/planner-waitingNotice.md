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
- **refused**: a browser that throws when asked to show one (some phones allow them only from a service worker) leaves Planner working; the error goes to the console.

## Out of scope
Asking for permission (`WaitingNoticeSetting.tsx`); notifications with Planner closed.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
        env.notify(title, body)
=======
        // A browser that refuses (some phones only show them from a service worker) must not stop Planner.
        try { env.notify(title, body) } catch (e) { console.warn('Planner could not show a notification:', e) }
>>>>>>> REPLACE
```
