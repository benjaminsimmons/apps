import type { PlannerData } from './types.ts'

type Rec = { id: string; updatedAt: string }

/** One millisecond after `time`, as an ISO 8601 time. */
function justAfter(time: string): string {
  return new Date(Date.parse(time) + 1).toISOString()
}

/** The records of `after`, each one the change stamped `now` but that was dated later than now given one millisecond after its old time. */
function keepAhead<T extends Rec>(before: T[] | undefined, after: T[] | undefined, now: string): T[] | undefined {
  if (after === undefined || before === undefined) return after
  const old = new Map(before.map((r) => [r.id, r.updatedAt]))
  let changed = false
  const kept = after.map((r) => {
    const was = old.get(r.id)
    if (was === undefined || r.updatedAt !== now || was <= now) return r
    changed = true
    return { ...r, updatedAt: justAfter(was) }
  })
  return changed ? kept : after
}

/**
 * An edit always beats the version it changed: a record dated later than now (saved on a device whose clock
 * was ahead) that a change stamps `now` is dated one millisecond after its old time instead, so the edit wins
 * every merge, "newest wins", against copies still holding the old version. Times the change set to anything
 * but `now` (a restored backup) are left alone.
 */
export function afterEdit(before: PlannerData, after: PlannerData, now: Date): PlannerData {
  if (after === before) return after
  const at = now.toISOString()
  const tasks = keepAhead(before.tasks, after.tasks, at)
  const lists = keepAhead(before.lists, after.lists, at)
  const areas = keepAhead(before.areas, after.areas, at)
  const plans = keepAhead(before.plans, after.plans, at)
  const fields = keepAhead(before.fields, after.fields, at)
  const searches = keepAhead(before.searches, after.searches, at)
  const proposals = keepAhead(before.proposals, after.proposals, at)
  const same = tasks === after.tasks && lists === after.lists && areas === after.areas && plans === after.plans && fields === after.fields && searches === after.searches && proposals === after.proposals
  if (same) return after
  return { ...after, tasks: tasks ?? after.tasks, lists: lists ?? after.lists, areas: areas ?? after.areas, plans: plans ?? after.plans, ...(fields && { fields }), ...(searches && { searches }), ...(proposals && { proposals }) }
}
