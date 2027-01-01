import { useEffect, useRef } from 'react'
import type { PlannerData } from './types.ts'
import { WAITING, waitingTasks, waitingText } from './waiting.ts'
import { workWaiting } from './workWaiting.ts'
import { stoppedWork } from './stoppedWork.ts'
import { codingOn } from './codingSetting.ts'
import { isBrief } from './briefSummary.ts'

/** What the notice needs from the browser, so tests can stand in for it. */
export interface NoticeEnv {
  permission: () => NotificationPermission | 'unsupported'
  notify: (title: string, body: string) => void
  badge: (count: number) => void
}

/** One thing waiting for the person: `key` changes when a new round of a work order's document arrives. */
export interface WaitingItem { key: string, label: string, title: string }

const WORK_LABEL: Record<string, string> = { cards: 'Cards to approve', 'build review': 'Build to review' }

const workLabel = (doc: { type: string; body: string }): string => {
  if (doc.type === 'cards' && isBrief(doc.body)) return 'Brief to approve'
  return WORK_LABEL[doc.type] ?? 'To review'
}

/** Everything App Builder's Waiting for you asks the person to act on: work orders to answer, then those that stopped (with Coding with AI on), then plans to approve and
 * builds to check, each task once. */
export function waitingItems(data: PlannerData): WaitingItem[] {
  const work = codingOn(data) ? workWaiting(data) : []
  const stopped = codingOn(data) ? stoppedWork(data) : []
  const inWork = new Set([...work, ...stopped].map((w) => w.task.id))
  const all = waitingTasks(data)
  return [
    ...work.map(({ task, doc }) => ({ key: task.id + ':' + doc.type + ':' + doc.round, label: workLabel(doc), title: task.title })),
    ...stopped.map(({ task }) => ({ key: task.id + ':stopped:' + (task.work?.triedAgainAt ?? ''), label: 'Stopped', title: task.title })),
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
  return { title: 'Waiting for you in App Builder', body: items.length === 1 ? named : items.length + ' new: ' + named }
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
 * allowed notifications), and with `badged`, for App Builder, keeps the app icon's badge at the number waiting. What was waiting at load is not new.
 * Planner and App Builder both notify for everything, so one open is enough; both open show one, as they share its tag. */
export function useWaitingNotice(data: PlannerData, loaded: boolean, env: NoticeEnv = browserNotice, badged = true): void {
  const seen = useRef<Set<string> | null>(null)
  useEffect(() => {
    if (!loaded) return
    const now = waitingItems(data)
    if (seen.current !== null) {
      const fresh = now.filter((i) => !seen.current?.has(i.key))
      if (fresh.length > 0 && env.permission() === 'granted') {
        const { title, body } = noticeText(fresh)
        // A browser that refuses (some phones only show them from a service worker) must not stop Planner.
        try { env.notify(title, body) } catch (e) { console.warn('Planner could not show a notification:', e) }
      }
    }
    seen.current = new Set(now.map((i) => i.key))
    env.badge(badged ? now.length : 0)
  }, [data, loaded, env, badged])
}
