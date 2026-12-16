/**
 * Lets Claude change a Planner file through the app's own code, while the app may have it open.
 *
 *   node --experimental-strip-types scripts/planner_edit.ts show  <file>
 *   node --experimental-strip-types scripts/planner_edit.ts apply <file> <calls.json>
 *
 * A call names an action from src/planner/actions.ts and its arguments, for example
 *   { "call": "save", "args": [{ "task": "Fix the queue" }, { "priority": "high" }] }
 * Any argument (or field inside one) written as { "list" | "task" | "area" | "plan": "<name>" }
 * is replaced by that record's id, looked up when the call runs, so a list added by one call
 * can be used by the next. Every call must succeed or nothing is written. The save is the app's
 * own: it rereads the file and merges by record, newest updatedAt winning, so changes made in
 * the open app meanwhile are kept.
 */
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import type { TextStore } from '../src/shared/storage.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { plannerActions } from '../src/planner/actions.ts'
import { DATA_FILE, loadData, saveData } from '../src/planner/persist.ts'
import { liveLists, listTasks } from '../src/planner/views.ts'

export interface Call {
  call: string
  args: unknown[]
}

/** A TextStore over one file: Planner's data file is `path`; it is written whole, then renamed over. */
export function fileStore(path: string): TextStore {
  const check = (name: string) => {
    if (name !== DATA_FILE) throw new Error(`planner_edit writes only the data file, not ${name}`)
  }
  return {
    kind: 'drive',
    label: path,
    async read(name) {
      check(name)
      try {
        return readFileSync(path, 'utf8')
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null
        throw e
      }
    },
    async write(name, text) {
      check(name)
      const temp = `${path}.${process.pid}.tmp`
      writeFileSync(temp, text)
      renameSync(temp, path)
    },
  }
}

const REF_KINDS = ['list', 'task', 'area', 'plan'] as const
type RefKind = typeof REF_KINDS[number]

function findId(data: PlannerData, kind: RefKind, name: string): string {
  const named = (() => {
    switch (kind) {
      case 'list': return liveLists(data).filter(l => l.name === name)
      case 'area': return data.areas.filter(a => !a.deleted && a.name === name)
      case 'plan': return data.plans.filter(p => !p.deleted && p.name === name)
      case 'task': {
        const live = data.tasks.filter(t => !t.deleted && t.title === name)
        const open = live.filter(t => !t.done)
        return open.length > 0 ? open : live
      }
    }
  })()
  if (named.length === 0) throw new Error(`no ${kind} "${name}"`)
  if (named.length > 1) throw new Error(`${named.length} ${kind}s "${name}"; use its id`)
  return named[0].id
}

function resolve(data: PlannerData, value: unknown): unknown {
  if (Array.isArray(value)) return value.map(v => resolve(data, v))
  if (value === null || typeof value !== 'object') return value
  const entries = Object.entries(value)
  if (entries.length === 1 && (REF_KINDS as readonly string[]).includes(entries[0][0]) && typeof entries[0][1] === 'string') {
    return findId(data, entries[0][0] as RefKind, entries[0][1])
  }
  return Object.fromEntries(entries.map(([k, v]) => [k, resolve(data, v)]))
}

/** Runs the calls in order through Planner's actions; throws on the first that fails. */
export function runCalls(data: PlannerData, calls: Call[], now: Date, newId: () => string = randomUUID): PlannerData {
  let current = data
  let failure: unknown = null
  const actions = plannerActions((change) => {
    try {
      current = change(current, now)
      return true
    } catch (e) {
      failure = e
      return false
    }
  }, newId)
  calls.forEach((c, i) => {
    const where = `call ${i + 1} (${c.call})`
    const action = (actions as unknown as Record<string, unknown>)[c.call]
    if (typeof action !== 'function') throw new Error(`${where}: no action "${c.call}"`)
    let args: unknown[]
    try {
      args = resolve(current, c.args ?? []) as unknown[]
    } catch (e) {
      throw new Error(`${where}: ${(e as Error).message}`)
    }
    const ok = (action as (...a: unknown[]) => boolean).apply(actions, args)
    if (!ok) throw new Error(`${where}: ${failure instanceof Error ? failure.message : String(failure)}`)
  })
  return current
}

/** Loads the file, runs the calls, and saves the way the app does (reread, merge, write). */
export async function applyCalls(store: TextStore, calls: Call[], now: Date = new Date(), newId: () => string = randomUUID): Promise<PlannerData> {
  const data = await loadData(store, now)
  return saveData(store, runCalls(data, calls, now, newId))
}

/** What Claude reads: areas, lists with their open tasks in the app's order, and plans. */
export function summary(data: PlannerData) {
  const areaName = new Map(data.areas.map(a => [a.id, a.name]))
  return {
    areas: data.areas.filter(a => !a.deleted).map(a => ({ id: a.id, name: a.name })),
    lists: liveLists(data).map(l => ({
      id: l.id,
      name: l.name,
      area: l.areaId === null ? null : areaName.get(l.areaId) ?? null,
      tasks: listTasks(data, l.id).filter(t => !t.done).map(t => ({
        id: t.id, title: t.title, priority: t.priority, myDay: t.myDay, focusId: t.focusId, notes: t.notes,
      })),
    })),
    plans: data.plans.filter(p => !p.deleted).map(p => ({ id: p.id, name: p.name, goal: p.goal, start: p.start, end: p.end, finished: p.finished })),
  }
}


async function main(argv: string[]): Promise<void> {
  const [command, file, callsFile] = argv
  if (command === 'show' && file) {
    console.log(JSON.stringify(summary(await loadData(fileStore(file), new Date())), null, 2))
  } else if (command === 'apply' && file && callsFile) {
    const calls = JSON.parse(readFileSync(callsFile, 'utf8')) as Call[]
    const saved = await applyCalls(fileStore(file), calls)
    console.log(`applied ${calls.length} calls; ${saved.tasks.filter(t => !t.deleted).length} tasks in the file`)
  } else {
    console.error('usage: planner_edit.ts show <file> | apply <file> <calls.json>')
    process.exitCode = 2
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e: Error) => { console.error(e.message); process.exitCode = 1 })
}
