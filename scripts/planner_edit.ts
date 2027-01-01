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
 *   node --experimental-strip-types scripts/planner_edit.ts prepare <your file> <Claude's copy> <calls.json> <draft> [--yours-time <time>]
 *   node --experimental-strip-types scripts/planner_edit.ts write   <draft> <Claude's copy> [--yours-time <time>] [--backup-dir <folder>]
 *
 * prepare records when the person's file last changed, beside the draft (<draft>.check.json); write
 * refuses if it has changed since, so the person's newer work is never written over. In folder mode
 * the time is the file's own; in Drive mode the downloaded copy's time means nothing, so Claude
 * passes the file's modifiedTime from the Drive connector with --yours-time, at both steps.
 * Before writing, write saves the agent's previous copy in the backup folder and keeps that agent's newest ten.
 *
 * A call names an action from src/planner/actions.ts and its arguments, for example
 *   { "call": "save", "args": [{ "task": "Fix the queue" }, { "priority": "high" }] }
 * Any argument (or field inside one) written as { "list" | "task" | "area" | "plan" | "field" | "layout" | "search": "<name>" }
 * is replaced by that record's id, looked up when the call runs, so a list added by one call
 * can be used by the next. `attachImage` takes the path of a PNG or JPEG and sends the image itself, shrunk to fit
 * 80 KB. A task's `custom` values are named by field: { "custom": { "Supplier": "Acme" } }. Every call must succeed or no draft is written.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, join, resolve as resolvePath } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import type { PlannerData } from '../src/planner/types.ts'
import { plannerActions } from '../src/planner/actions.ts'
import { exportJson, mergeData, parseJson } from '../src/planner/transfer.ts'
import { sprintIds } from '../src/planner/plannerOnly.ts'
import { liveLists, listTasks } from '../src/planner/views.ts'
import { liveFields } from '../src/planner/customFields.ts'
import { CLAUDE_FILE } from '../src/planner/persist.ts'
import { checkCopyOnly, CLOUD_FILE, COPY_AGENTS, COPY_ONLY, copyFile, copyOnly, isCopyFile } from '../src/planner/agentCopies.ts'
import { layouts } from '../src/planner/layouts.ts'
import { liveSearches } from '../src/planner/query.ts'
import { describeProposal, liveProposals } from '../src/planner/proposals.ts'
import { readImageFile } from './image_file.ts'

export interface Call {
  call: string
  args: unknown[]
}

const REF_KINDS = ['list', 'task', 'area', 'plan', 'field', 'layout', 'search'] as const
type RefKind = typeof REF_KINDS[number]

function findId(data: PlannerData, kind: RefKind, name: string): string {
  const named = (() => {
    switch (kind) {
      case 'list': return liveLists(data).filter(l => l.name === name)
      case 'area': return data.areas.filter(a => !a.deleted && a.name === name)
      case 'field': return liveFields(data).filter(f => f.name === name)
      case 'plan': return data.plans.filter(p => !p.deleted && p.name === name)
      case 'layout': return layouts(data).filter(l => l.name === name)
      case 'search': return liveSearches(data).filter(s => s.name === name)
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

/** A task's custom values, given by field name (or id), by field id. */
function byFieldId(data: PlannerData, values: unknown): unknown {
  if (values === null || typeof values !== 'object') return values
  const ids = new Set(liveFields(data).map(f => f.id))
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [ids.has(k) ? k : findId(data, 'field', k), v]))
}

function resolve(data: PlannerData, value: unknown): unknown {
  if (Array.isArray(value)) return value.map(v => resolve(data, v))
  if (value === null || typeof value !== 'object') return value
  const entries = Object.entries(value)
  if (entries.length === 1 && (REF_KINDS as readonly string[]).includes(entries[0][0]) && typeof entries[0][1] === 'string') {
    return findId(data, entries[0][0] as RefKind, entries[0][1])
  }
  return Object.fromEntries(entries.map(([k, v]) => [k, k === 'custom' ? byFieldId(data, v) : resolve(data, v)]))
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
      // attachImage names an image file: it goes to Planner as a data URL of at most 80 KB, shrunk if need be.
      if (c.call === 'attachImage' && typeof args[1] === 'string') args = [args[0], readImageFile(args[1]), ...args.slice(2)]
    } catch (e) {
      throw new Error(`${where}: ${(e as Error).message}`, { cause: e })
    }
    const ok = (action as (...a: unknown[]) => boolean).apply(actions, args)
    if (!ok) throw new Error(`${where}: ${failure instanceof Error ? failure.message : String(failure)}`)
  })
  return current
}

/** The person's data with Claude's copy, and any other agents' copies, merged in, newest record winning, as Planner
 * merges them; so a task an agent has written only to its own copy so far can still be found. */
export function merged(yoursText: string, claudeText: string | null, otherTexts: string[] = []): PlannerData {
  // Yours first, so a tie (the same millisecond) keeps your record, as Planner and the runner's spec/work_merge.py do.
  return [claudeText, ...otherTexts].reduce<PlannerData>((data, text) => (text === null ? data : mergeData(data, parseJson(text))), parseJson(yoursText))
}

/** The other agents' copies beside the one being written (planner-qwen.json beside planner-claude.json), read only. */
export function otherCopies(copyPath: string): string[] {
  const own = COPY_AGENTS.find((a) => basename(copyPath).endsWith(copyFile(a)))
  if (own === undefined) return []
  return COPY_AGENTS.filter((a) => a !== own).map((a) => copyPath.slice(0, copyPath.length - copyFile(own).length) + copyFile(a))
    .filter((p) => existsSync(p)).map((p) => readFileSync(p, 'utf8'))
}

const decisionsOf = (data: PlannerData): string =>
  JSON.stringify([data.tasks.filter(t => t.decisions !== undefined).map(t => [t.id, t.decisions]).sort(), (data.settings as { agents?: unknown }).agents ?? null])

/** The text of Claude's next copy: both files merged, then the calls run, without Ben's decisions or the agent settings,
 * which only Planner writes. Refuses calls that change a decision or the agent settings. Writes nothing. */
export function prepare(yoursText: string, claudeText: string | null, calls: Call[], now: Date = new Date(), newId: () => string = randomUUID, otherTexts: string[] = []): string {
  const before = merged(yoursText, claudeText, otherTexts)
  const after = runCalls(before, calls, now, newId)
  if (decisionsOf(after) !== decisionsOf(before)) throw new Error(COPY_ONLY)
  return exportJson(copyOnly(after))
}

/** Rewrites an agent's copy (Claude's, or another agent's planner-<agent>.json) in place, so the file keeps its identity in Drive.
 * Refuses any other file, and a draft holding a decision or the agent settings. */
export function writeClaudeCopy(path: string, text: string): void {
  if (!isCopyFile(basename(path))) throw new Error(`only an agent's copy (a file ending ${CLAUDE_FILE}, or planner-<agent>.json) may be written, not ${basename(path)}`)
  // Planner never makes the cloud session's copy, so the first write does; every other copy must be Planner's own file.
  if (!existsSync(path) && !basename(path).endsWith(CLOUD_FILE)) throw new Error(`${path} does not exist: press Let <agent> edit in Planner's Settings first, so Planner makes it`)
  checkCopyOnly(parseJson(text))   // never write a draft Planner could not read, or one holding Ben's decisions
  writeFileSync(path, text)   // truncates and rewrites the same file; never deletes or renames it
}

/** What Claude reads: custom fields, areas, lists with their open tasks in the app's order, plans, the settings, task layouts and saved searches, and the proposals still waiting, each marked by: "gemini" when Gemini made it. */
export function summary(data: PlannerData) {
  const areaName = new Map(data.areas.map(a => [a.id, a.name]))
  const sprints = sprintIds(data)
  const fields = liveFields(data)
  const custom = (values: Record<string, unknown> | undefined) => {
    const named = fields.filter(f => values?.[f.id] !== undefined).map(f => [f.name, values?.[f.id]])
    return named.length === 0 ? undefined : Object.fromEntries(named) as Record<string, unknown>
  }
  return {
    fields: fields.map(f => ({ id: f.id, name: f.name, type: f.type, options: f.options })),
    areas: data.areas.filter(a => !a.deleted).map(a => ({ id: a.id, name: a.name })),
    lists: liveLists(data).map(l => ({
      id: l.id,
      name: l.name,
      area: l.areaId === null ? null : areaName.get(l.areaId) ?? null,
      tasks: listTasks(data, l.id).filter(t => !t.done).map(t => ({
        id: t.id, title: t.title, priority: t.priority, myDay: t.myDay, focusId: t.focusId, notes: t.notes, custom: custom(t.custom),
      })),
    })),
    plans: data.plans.filter(p => !p.deleted).map(p => ({ id: p.id, name: p.name, goal: p.goal, start: p.start, end: p.end, finished: p.finished, sprint: sprints.has(p.id) })),
    settings: { extras: data.settings.extras, moveButtons: data.settings.moveButtons === true, repo: data.settings.repo ?? null },
    layouts: layouts(data).map(l => ({ id: l.id, name: l.name, fields: l.fields })),
    searches: liveSearches(data).map(s => ({ id: s.id, name: s.name, done: s.done, groups: s.groups, show: s.show ?? 'list' })),
    proposals: liveProposals(data).map(p => ({ id: p.id, proposal: describeProposal(data, p), why: p.why, ...(p.by && { by: p.by }) })),
  }
}

/** Whose copy the file is, for example "Qwen's copy" for test-planner-qwen.json. */
export function copyLabel(path: string): string {
  const agent = COPY_AGENTS.find((a) => basename(path).endsWith(copyFile(a)))
  return agent ? agent[0].toUpperCase() + agent.slice(1) + "'s copy" : basename(path)
}

/** How many backups of each agent's copy write keeps. */
export const KEEP_BACKUPS = 10

interface Check { yours: string, time: string, drive: boolean }
const checkPath = (draft: string) => `${draft}.check.json`

/** Saves an agent's current copy in `dir` (made if missing) as planner-<agent>-<time>.json, then keeps only that agent's newest KEEP_BACKUPS. */
export function backupCopy(path: string, dir: string, now: Date = new Date()): string {
  const agent = COPY_AGENTS.find((a) => basename(path).endsWith(copyFile(a))) ?? 'claude'
  mkdirSync(dir, { recursive: true })
  const to = join(dir, `planner-${agent}-${now.toISOString().replaceAll(':', '-')}.json`)
  copyFileSync(path, to)
  const mine = new RegExp(`^planner-${agent}-\\d.+\\.json$`)
  const all = readdirSync(dir).filter(n => mine.test(n)).sort()
  for (const old of all.slice(0, Math.max(0, all.length - KEEP_BACKUPS))) rmSync(join(dir, old))
  return to
}

/** prepare, on files: writes the draft, and beside it when the person's file last changed. */
export function prepareFiles(yours: string, claude: string, callsPath: string, draft: string, opts: { yoursTime?: string, now?: Date }): number {
  const calls = JSON.parse(readFileSync(callsPath, 'utf8')) as Call[]
  writeFileSync(draft, prepare(readFileSync(yours, 'utf8'), readOrNull(claude), calls, opts.now, randomUUID, otherCopies(claude)))
  const check: Check = opts.yoursTime !== undefined
    ? { yours: resolvePath(yours), time: opts.yoursTime, drive: true }
    : { yours: resolvePath(yours), time: statSync(yours).mtime.toISOString(), drive: false }
  writeFileSync(checkPath(draft), JSON.stringify(check))
  return calls.length
}

/** write, on files: refuses if the person's file changed since prepare, backs up the agent's copy, then writes it in place. */
export function writeFiles(draft: string, claude: string, opts: { yoursTime?: string, backupDir?: string, now?: Date }): void {
  if (!existsSync(checkPath(draft))) throw new Error(`${draft} has no record from prepare: run prepare first`)
  const check = JSON.parse(readFileSync(checkPath(draft), 'utf8')) as Check
  if (check.drive && opts.yoursTime === undefined) throw new Error('this draft was prepared in Drive mode: pass --yours-time with the file\'s modifiedTime from the Drive connector')
  const now = opts.yoursTime ?? statSync(check.yours).mtime.toISOString()
  if (now !== check.time) throw new Error(`your file has changed since prepare (${check.time}, now ${now}): read it again and prepare again`)
  const text = readFileSync(draft, 'utf8')
  checkCopyOnly(parseJson(text))
  if (existsSync(claude) && isCopyFile(basename(claude))) backupCopy(claude, opts.backupDir ?? join(tmpdir(), 'planner-claude-backups'), opts.now)
  writeClaudeCopy(claude, text)
}

function option(argv: string[], name: string): string | undefined {
  const i = argv.indexOf(name)
  return i >= 0 ? argv[i + 1] : undefined
}

const readOrNull = (path: string | undefined): string | null => (path !== undefined && existsSync(path) ? readFileSync(path, 'utf8') : null)

function main(argv: string[]): void {
  const yoursTime = option(argv, '--yours-time')
  const backupDir = option(argv, '--backup-dir')
  const [command, a, b, c, d] = argv.filter((v, i) => !v.startsWith('--') && !argv[i - 1]?.startsWith('--'))
  if (command === 'show' && a) {
    console.log(JSON.stringify(summary(merged(readFileSync(a, 'utf8'), readOrNull(b))), null, 2))
  } else if (command === 'prepare' && a && b && c && d) {
    const n = prepareFiles(a, b, c, d, { yoursTime })
    console.log(`prepared ${n} calls into ${d}`)
  } else if (command === 'write' && a && b) {
    writeFiles(a, b, { yoursTime, backupDir })
    console.log(`wrote ${copyLabel(b)}: ${b}`)
  } else {
    console.error('usage: planner_edit.ts show <your file> [<Claude copy>] | prepare <your file> <Claude copy> <calls.json> <draft> [--yours-time <time>] | write <draft> <Claude copy> [--yours-time <time>] [--backup-dir <folder>]')
    process.exitCode = 2
  }
}

// realpath, so the check holds when the file is reached through a linked folder (macOS /var is /private/var)
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    main(process.argv.slice(2))
  } catch (e) {
    console.error((e as Error).message)
    process.exitCode = 1
  }
}
