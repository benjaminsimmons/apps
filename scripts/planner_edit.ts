/**
 * Lets Claude change Planner through the app's own code, while the person works in it too.
 *
 * Claude never writes the person's file. It reads that file (in Drive mode, downloaded through
 * the Drive connector, so it is the version in Drive; in folder mode, straight from the folder),
 * merges in its own copy, `planner-claude.json`, makes its changes, and writes the result into its
 * own copy, in place. Planner merges that copy in, newest change winning
 * (#361 (Planner: merge Claude's own copy of the file, in a folder or in Drive)).
 *
 *   node --experimental-strip-types scripts/planner_edit.ts show    <your file> [<Claude's copy>]
 *   node --experimental-strip-types scripts/planner_edit.ts prepare <your file> <Claude's copy> <calls.json> <draft>
 *   node --experimental-strip-types scripts/planner_edit.ts write   <draft> <Claude's copy>
 *
 * Between prepare and write, Claude checks that the person's file has not changed since it was
 * read; if it has, it reads it again and prepares again.
 *
 * A call names an action from src/planner/actions.ts and its arguments, for example
 *   { "call": "save", "args": [{ "task": "Fix the queue" }, { "priority": "high" }] }
 * Any argument (or field inside one) written as { "list" | "task" | "area" | "plan": "<name>" }
 * is replaced by that record's id, looked up when the call runs, so a list added by one call
 * can be used by the next. Every call must succeed or no draft is written.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { randomUUID } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import type { PlannerData } from '../src/planner/types.ts'
import { plannerActions } from '../src/planner/actions.ts'
import { exportJson, mergeData, parseJson } from '../src/planner/transfer.ts'
import { liveLists, listTasks } from '../src/planner/views.ts'
import { CLAUDE_FILE } from '../src/planner/persist.ts'

export interface Call {
  call: string
  args: unknown[]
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
      throw new Error(`${where}: ${(e as Error).message}`, { cause: e })
    }
    const ok = (action as (...a: unknown[]) => boolean).apply(actions, args)
    if (!ok) throw new Error(`${where}: ${failure instanceof Error ? failure.message : String(failure)}`)
  })
  return current
}

/** The person's data with Claude's copy merged in, newest record winning, as Planner merges it. */
export function merged(yoursText: string, claudeText: string | null): PlannerData {
  const yours = parseJson(yoursText)
  return claudeText === null ? yours : mergeData(parseJson(claudeText), yours)
}

/** The text of Claude's next copy: both files merged, then the calls run. Writes nothing. */
export function prepare(yoursText: string, claudeText: string | null, calls: Call[], now: Date = new Date(), newId: () => string = randomUUID): string {
  return exportJson(runCalls(merged(yoursText, claudeText), calls, now, newId))
}

/** Rewrites Claude's copy in place, so the file keeps its identity in Drive. Refuses any other file. */
export function writeClaudeCopy(path: string, text: string): void {
  if (!basename(path).endsWith(CLAUDE_FILE)) throw new Error(`only Claude's copy (a file ending ${CLAUDE_FILE}) may be written, not ${basename(path)}`)
  if (!existsSync(path)) throw new Error(`${path} does not exist: press Let Claude edit in Planner's Settings first, so Planner makes it`)
  parseJson(text)   // never write a draft Planner could not read
  writeFileSync(path, text)   // truncates and rewrites the same file; never deletes or renames it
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

const readOrNull = (path: string | undefined): string | null => (path !== undefined && existsSync(path) ? readFileSync(path, 'utf8') : null)

function main(argv: string[]): void {
  const [command, a, b, c, d] = argv
  if (command === 'show' && a) {
    console.log(JSON.stringify(summary(merged(readFileSync(a, 'utf8'), readOrNull(b))), null, 2))
  } else if (command === 'prepare' && a && b && c && d) {
    const calls = JSON.parse(readFileSync(c, 'utf8')) as Call[]
    const draft = prepare(readFileSync(a, 'utf8'), readOrNull(b), calls)
    writeFileSync(d, draft)
    console.log(`prepared ${calls.length} calls into ${d}; check your file has not changed, then write`)
  } else if (command === 'write' && a && b) {
    writeClaudeCopy(b, readFileSync(a, 'utf8'))
    console.log(`wrote Claude's copy: ${b}`)
  } else {
    console.error('usage: planner_edit.ts show <your file> [<Claude copy>] | prepare <your file> <Claude copy> <calls.json> <draft> | write <draft> <Claude copy>')
    process.exitCode = 2
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2))
  } catch (e) {
    console.error((e as Error).message)
    process.exitCode = 1
  }
}
