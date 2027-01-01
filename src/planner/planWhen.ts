/** When a Focus plan or sprint starts or ends, in a few words, for its box in the menu and its page. */
import type { DateString, FocusPlan } from './types.ts'
import { daysLeft } from './planViews.ts'
import { formatDue } from './dates.ts'

/** When a plan that has not started begins, such as "starts 24 Dec"; '' once it has started. */
export function planStarts(plan: FocusPlan, today: DateString): string {
  if (plan.start <= today) return ''
  return 'starts ' + formatDue(plan.start, '0001-01-01').split(' ').slice(0, 2).join(' ')
}

/** How far a plan has got and how long it has, such as "2 of 8 done · 12 days left". */
export function planFacts(plan: FocusPlan, progress: { done: number; total: number }, today: DateString): string {
  return String(progress.done) + ' of ' + String(progress.total) + ' done · ' + (planStarts(plan, today) || daysLeft(plan, today))
}
