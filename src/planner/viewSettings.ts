import type { PlannerData, Settings, TaskLayout } from './types.ts'
import { unknownParts } from './unknownParts.ts'
import { PlannerError } from './lists.ts'
import { repoName } from './codeLinks.ts'

export function setExtras(data: PlannerData, on: boolean): PlannerData {
  return {
    ...data,
    settings: {
      ...data.settings,
      extras: on,
    },
  }
}

export function setMoveButtons(data: PlannerData, on: boolean): PlannerData {
  return {
    ...data,
    settings: {
      ...data.settings,
      moveButtons: on,
    },
  }
}

/** The repository for task links (GitHub or Azure DevOps), read by `repoName`; blank text removes it ("Planner: link a task's spec cards and branch"). */
export function setRepo(data: PlannerData, text: string): PlannerData {
  const settings = { ...data.settings }
  if (text.trim() === '') {
    delete settings.repo
    return { ...data, settings }
  }
  const repo = repoName(text)
  if (repo === null) throw new PlannerError('Write the repository as owner/name, such as octo-org/planner, or paste its GitHub or Azure DevOps address.')
  return { ...data, settings: { ...settings, repo } }
}

const KNOWN = ['extras', 'moveButtons', 'layouts', 'changed', 'repo']
const layoutKey = (id: string): string => `layout:${id}`
const time = (s: Settings, key: string): string => s.changed?.[key] ?? ''
const byId = (s: Settings): Map<string, TaskLayout> => new Map((s.layouts ?? []).map((l) => [l.id, l]))

/** `next` with the time of each setting and layout that changed, always later than its change before, even one from a device with a fast clock. The same `next` when none changed. */
export function stampSettings(data: PlannerData, next: PlannerData, now: Date): PlannerData {
  const [a, b] = [data.settings, next.settings]
  const [was, is] = [byId(a), byId(b)]
  const keys = [...new Set([...was.keys(), ...is.keys()])].filter((id) => was.get(id) !== is.get(id)).map(layoutKey)
  if (a.extras !== b.extras) keys.push('extras')
  if ((a.moveButtons === true) !== (b.moveButtons === true)) keys.push('moveButtons')
  if (a.repo !== b.repo) keys.push('repo')
  if (keys.length === 0) return next
  const changed = { ...a.changed }
  for (const key of keys) changed[key] = new Date(Math.max(now.getTime(), (Date.parse(time(a, key)) || 0) + 1)).toISOString()
  return { ...next, settings: { ...b, changed } }
}

/** The backup's settings merged into `mine`, the backup's winning like its tasks: every part it holds (each part it has a time for, each layout, a setting that is on, and any it does not know) is stamped `now`, or one millisecond after `mine`'s time when that is later. A part only `mine` has is kept. */
export function restoreSettings(mine: Settings, backup: Settings, now: Date): Settings {
  const keys = new Set([...Object.keys(backup.changed ?? {}), ...(backup.layouts ?? []).map((l) => layoutKey(l.id)), ...Object.keys(unknownParts(backup, KNOWN))])
  if (backup.extras) keys.add('extras')
  if (backup.moveButtons === true) keys.add('moveButtons')
  if (backup.repo !== undefined) keys.add('repo')
  if (keys.size === 0) return mergeSettings(backup, mine)
  const changed = { ...backup.changed }
  for (const key of keys) changed[key] = new Date(Math.max(now.getTime(), (Date.parse(time(mine, key)) || 0) + 1)).toISOString()
  return mergeSettings({ ...backup, changed }, mine)
}

/** True for settings nobody has changed, as in an empty Planner. */
export function untouched(s: Settings): boolean {
  return s.changed === undefined && !s.extras && s.moveButtons !== true && s.repo === undefined && (s.layouts ?? []).length === 0
}

/** Both copies' settings as one: for each setting and each layout, the side that changed it last wins. With no times, as in older files, a setting that is on and every layout are kept. */
export function mergeSettings(mine: Settings, theirs: Settings): Settings {
  const pick = <T>(key: string, m: T, t: T, even: T): T => {
    const [a, b] = [time(mine, key), time(theirs, key)]
    return a === b ? even : a > b ? m : t
  }
  const flag = (key: 'extras' | 'moveButtons'): boolean => {
    const [m, t] = [mine[key] === true, theirs[key] === true]
    return pick(key, m, t, m || t)
  }
  // Starts from `mine`, so settings that are the same keep their order and the file's text does not change.
  // A setting this version does not know: the side that changed it last, or the saved one when there are no times.
  const [m0, t0] = [mine, theirs].map((s) => unknownParts(s, KNOWN))
  const unknown = Object.fromEntries(Object.keys({ ...m0, ...t0 }).map((key) => [key, pick(key, m0[key] ?? t0[key], t0[key] ?? m0[key], t0[key] ?? m0[key])]))
  const merged: Settings = { ...mine, ...unknown, extras: flag('extras') }
  const moveButtons = flag('moveButtons')
  if (moveButtons || mine.moveButtons !== undefined) merged.moveButtons = moveButtons
  // The repository: the side that set or cleared it last; with no times, the one that has it.
  const repo = pick('repo', mine.repo, theirs.repo, mine.repo ?? theirs.repo)
  if (repo === undefined) delete merged.repo
  else merged.repo = repo
  const [m, t] = [byId(mine), byId(theirs)]
  const layouts = [...new Set([...m.keys(), ...t.keys()])]
    .map((id) => pick(layoutKey(id), m.get(id), t.get(id), m.get(id) ?? t.get(id)))
    .filter((l) => l !== undefined)
  if (layouts.length > 0 || mine.layouts !== undefined) merged.layouts = layouts
  if (mine.changed !== undefined || theirs.changed !== undefined) {
    const changed = { ...mine.changed }
    for (const key of Object.keys(theirs.changed ?? {})) if (time(theirs, key) > time(mine, key)) changed[key] = time(theirs, key)
    merged.changed = changed
  }
  return merged
}
