# planner transfer.ts

**File:** `src/planner/transfer.ts`
**Tests:** `tests/planner-transfer.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/dates.ts`, `src/planner/lists.ts`, `src/planner/layouts.ts`, `src/planner/viewSettings.ts`, `src/shared/records.ts`, `src/shared/csv.ts`, `src/planner/customFields.ts`, `src/planner/unknownParts.ts`

## Purpose
Backups and spreadsheets: the whole Planner as a JSON file (to restore, or to merge with a copy from another device),
and the tasks as a CSV file that opens in Excel or Google Sheets.

## Interface
```ts
import type { PlannerData } from './types.ts'

export const CSV_HEADER: string[]

export function exportJson(data: PlannerData): string
export function parseJson(text: string): PlannerData
export function mergeData(mine: PlannerData, theirs: PlannerData): PlannerData
export function restoreData(mine: PlannerData, backup: PlannerData, now: Date): PlannerData
export function exportCsv(data: PlannerData): string
```

## Rules
- **export-json**: `exportJson(data)` is `JSON.stringify(data, null, 2)`.
- **parse-json**: `parseJson` returns the parsed data when it is an object with `version` equal to 1 and `lists`, `tasks`, `areas` and `plans` all arrays, and `settings` an object. When `settings.extras` is not a boolean it becomes `false`.
- **parse-move-buttons**: `settings.moveButtons` is kept only when it is `true`; anything else leaves it out ("Remove order arrows from steps as they are now sortable").
- **parse-layouts**: when `settings.layouts` is an array, the settings also get `layouts`: each entry that is an object with a string `id` and a string `name`, as `{ id, name, fields }`, where `fields` keeps only the entries of its `fields` array that are in `ALL_FIELDS` (imported from `./layouts.ts`), in the order written; a missing or odd `fields` becomes `[]`. Other entries are dropped. When `settings.layouts` is not an array, `layouts` is left out (Planner: named task screen layouts you can switch).
- **parse-json-records**: `parseJson` checks every record, so a hand-edited backup can never break the screens. A record is kept only when it is an object whose `id` and `updatedAt` are strings, and: a list or area also has a string `name`; a task also has strings `listId` and `title`; a plan also has strings `name`, `start` and `end`. Other records are left out. Fields of a kept record that are missing or of the wrong type get their defaults, exactly as in the Shape: a task's `done` and `important` false; `myDay`, `due`, `remind`, `focusId` and `completedAt` null; `repeat` `'none'` (unless one of the six repeats); `notes` `''`; `priority` `''` (unless high, medium or low); `createdAt` its `updatedAt`; `rank` kept only when it is a finite number and `doneWhen` only when it is text that is not blank, otherwise left out (no key); every other field of a kept record that the app does not know is kept as it is, so other apps and Claude can add their own (#329 (Planner: a Done when field on tasks, and keep fields it does not know)); `steps` only the entries that are objects with string `id` and `title`, each `done` true only when it was true. A list's `areaId` is null unless a string; a plan's `goal` is `''` unless a string and `finished` is true only when it was true. `deleted` is kept only when it is a boolean.
- **parse-json-bad**: text that is not JSON, or JSON of another shape, throws `PlannerError('This file is not a Planner backup.')` (from `lists.ts`).
- **parse-settings-times**: `settings.changed` keeps only its entries whose value is a string that `Date.parse` reads, written again with `toISOString()` so they compare rightly; with none left it is left out.
- **restore-data**: `restoreData(mine, backup, now)` gives every list, task, area and plan in `backup` `updatedAt: now.toISOString()` (keeping all its other fields, including `deleted`), then returns `{ ...mergeData(stamped, mine), settings }`, where `settings` is the backup's when `mine`'s were never changed (`untouched` in `viewSettings.ts`), and `mine`'s otherwise (the stamped backup first, so it wins even when the times are equal). So everything in the backup comes back as it was, even when it was changed or deleted here after the backup, records made after the backup are kept, and the settings here are kept.
- **reachable**: a merge that leaves a deleted list with tasks that are not deleted brings that list back, with `updatedAt` one millisecond after its deletion (counted from 1970 when that is not a date), so a task is never hidden and every copy agrees.
- **merge**: `mergeData` merges `lists`, `tasks`, `areas` and `plans` each with `mergeRecords(mine.x, theirs.x)`, merges the settings with `mergeSettings(mine.settings, theirs.settings)` from `viewSettings.ts`, and has `version: 1`.
- **custom-repeat** ("Add a custom repeat schedule eg  every x days. Or every mon wed fri"): a task whose `repeat` is `'custom'` keeps it, and its `repeatRule`, only when `isRepeatRule(r.repeatRule)` (from `./dates.ts`) is true; otherwise its `repeat` is `'none'`. A task with any other repeat has no `repeatRule` key. In the CSV the Repeat column of a custom repeat is `repeatText(task.repeatRule)` (from `./dates.ts`), such as `Every 2 weeks on Mon, Wed`.
- **csv-header**: `CSV_HEADER` is `['Title', 'List', 'Done', 'Due', 'Important', 'My Day', 'Repeat', 'Notes', 'Steps', 'Priority', 'Focus plan', 'Created', 'Completed']`.
- **csv-rows**: `exportCsv` is `toCsv(CSV_HEADER, rows)` with one row per live task (not `deleted: true`) whose list is live, in order: the title; the list's name; `'yes'` or `'no'`; the due date or `''`; `'yes'` or `'no'`; the My Day date or `''`; the repeat, or `''` for `'none'`; the notes; the steps, each written `[x] ` (done) or `[ ] ` (not done) before its title, joined with `'; '`; the priority; the Focus plan's name or `''`; `createdAt`; `completedAt` or `''`.
- **fields**: `fields` is read when it is a list, keeping fields of types this version does not know, merged with `mergeRecords`, stamped by `restoreData`, and left out when the file has none. A task's `custom` is kept when it is an object.
- **unknown-kept**: top-level parts, settings, layout fields and step fields this version does not know are kept when read, merged and restored, through `unknownParts.ts`.
- **own-parts**: `ownParts(data)` is the settings and the unknown parts that are not records.
- **csv-fields**: `exportCsv` adds one column per live custom field, in order, after `CSV_HEADER`.

## Shape
The settings are read exactly like this, copied line for line: keep the `isField` helper and filter the fields with `.filter(isField)`; never write `ALL_FIELDS.includes(f)` with a plain string, which does not type-check (with `import type { LayoutField, Settings } from './types.ts'` and `import { ALL_FIELDS } from './layouts.ts'`):
```ts
const isField = (f: unknown): f is LayoutField => typeof f === 'string' && (ALL_FIELDS as string[]).includes(f)
function cleanSettings(s: Raw): Settings {
  const settings: Settings = { extras: s.extras === true }
  if (s.moveButtons === true) settings.moveButtons = true
  if (Array.isArray(s.layouts)) {
    settings.layouts = s.layouts
      .filter((l): l is Raw => isRaw(l) && typeof l.id === 'string' && typeof l.name === 'string')
      .map((l) => ({ id: l.id as string, name: l.name as string, fields: Array.isArray(l.fields) ? l.fields.filter(isField) : [] }))
  }
  if (isRaw(s.changed)) {
    const times = Object.entries(s.changed).filter((e): e is [string, string] => typeof e[1] === 'string' && !Number.isNaN(Date.parse(e[1])))
    if (times.length > 0) settings.changed = Object.fromEntries(times.map(([k, v]) => [k, new Date(v).toISOString()]))
  }
  return settings
}
```
```ts
type Raw = Record<string, unknown>
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown, otherwise: string): string => (typeof v === 'string' ? v : otherwise)
const textOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null)
const has = (v: unknown, keys: string[]): v is Raw => isRaw(v) && ['id', 'updatedAt', ...keys].every((k) => typeof v[k] === 'string')
const REPEATS: Repeat[] = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly']
const PRIORITIES: Priority[] = ['', 'high', 'medium', 'low']

/** A record's common fields, plus any fields the app does not know, kept as they are. */
type Rec = { id: string; updatedAt: string; deleted?: boolean; [key: string]: unknown }
function base(r: Raw): Rec {
  // Fields the app does not know are kept as they are, so other apps and Claude can add their own.
  const { deleted, ...rest } = r
  const rec: Rec = { ...rest, id: r.id as string, updatedAt: r.updatedAt as string }
  if (typeof deleted === 'boolean') rec.deleted = deleted
  return rec
}
function cleanStep(s: unknown): Step[] {
  return isRaw(s) && typeof s.id === 'string' && typeof s.title === 'string' ? [{ id: s.id, title: s.title, done: s.done === true }] : []
}
function cleanTask(r: Raw): Task {
  const task: Task = {
    ...base(r), listId: r.listId as string, title: r.title as string,
    done: r.done === true, important: r.important === true,
    myDay: textOrNull(r.myDay), due: textOrNull(r.due), remind: textOrNull(r.remind),
    repeat: REPEATS.find((x) => x === r.repeat) ?? 'none', notes: text(r.notes, ''),
    steps: Array.isArray(r.steps) ? r.steps.flatMap(cleanStep) : [],
    priority: PRIORITIES.find((x) => x === r.priority) ?? '', focusId: textOrNull(r.focusId),
    createdAt: text(r.createdAt, r.updatedAt as string), completedAt: textOrNull(r.completedAt),
  }
  if (r.repeat === 'custom' && isRepeatRule(r.repeatRule)) { task.repeat = 'custom'; task.repeatRule = r.repeatRule }
  else delete task.repeatRule
  if (typeof r.rank === 'number' && Number.isFinite(r.rank)) task.rank = r.rank
  else delete task.rank
  if (typeof r.doneWhen === 'string' && r.doneWhen.trim() !== '') task.doneWhen = r.doneWhen
  else delete task.doneWhen
  return task
}
// cleanList, cleanArea and cleanPlan follow the same pattern: each starts from `...base(r)` (typed `Rec`, never `Record<string, unknown>`), so id and updatedAt are typed.

const NOT_BACKUP = 'This file is not a Planner backup.'
function readObject(text: string): Raw {
  try {
    const value: unknown = JSON.parse(text)
    if (isRaw(value)) return value
  } catch {
    // not JSON: falls through to the error below
  }
  throw new PlannerError(NOT_BACKUP)
}

export function parseJson(text: string): PlannerData {
  const raw = readObject(text)
  const { lists, tasks, areas, plans, settings } = raw   // consts, so the checks below narrow them
  if (raw.version !== 1 || !Array.isArray(lists) || !Array.isArray(tasks) || !Array.isArray(areas)
    || !Array.isArray(plans) || !isRaw(settings)) throw new PlannerError(NOT_BACKUP)
  return {
    version: 1,
    lists: lists.filter((r) => has(r, ['name'])).map(cleanList),
    tasks: tasks.filter((r) => has(r, ['listId', 'title'])).map(cleanTask),
    areas: areas.filter((r) => has(r, ['name'])).map(cleanArea),
    plans: plans.filter((r) => has(r, ['name', 'start', 'end'])).map(cleanPlan),
    settings: cleanSettings(settings),   // extras, plus layouts when the file has them
  }
}
```
```
No `any` anywhere, and no `as` except those in `base` and `cleanTask` above.

## Out of scope
Reading CSV (the paste-in import does that), other file types.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { PlannerData, PlannerList, Task, Area, FocusPlan, Settings, LayoutField } from './types.ts'
=======
import type { CustomField, FieldType, PlannerData, PlannerList, Task, Area, FocusPlan, Settings, LayoutField } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { ALL_FIELDS } from './layouts.ts'
=======
import { liveFields, valueText } from './customFields.ts'
import { mergeUnknown, plainParts, touchUnknown, unknownParts, type Parts } from './unknownParts.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH

function cleanStep(s: unknown): { id: string; title: string; done: boolean }[] {
  return isRaw(s) && typeof s.id === 'string' && typeof s.title === 'string' ? [{ id: s.id, title: s.title, done: s.done === true }] : []
=======

/** A custom field, of any type: one from a later version is kept and not shown. */
function cleanField(r: Raw): CustomField {
  const field: CustomField = { ...base(r), name: r.name as string, type: r.type as FieldType }
  if (Array.isArray(r.options)) field.options = r.options.filter((o): o is string => typeof o === 'string')
  else delete field.options
  if (typeof r.rank !== 'number' || !Number.isFinite(r.rank)) delete field.rank
  return field
}

function cleanStep(s: unknown): { id: string; title: string; done: boolean }[] {
  return isRaw(s) && typeof s.id === 'string' && typeof s.title === 'string' ? [{ ...s, id: s.id, title: s.title, done: s.done === true }] : []
>>>>>>> REPLACE
<<<<<<< SEARCH
  else delete task.doneWhen
  return task
=======
  else delete task.doneWhen
  if (!isRaw(r.custom)) delete task.custom
  return task
>>>>>>> REPLACE
<<<<<<< SEARCH
const isField = (f: unknown): f is LayoutField => typeof f === 'string' && (ALL_FIELDS as string[]).includes(f)
=======
// A field this version does not know is kept in the layout and not shown.
const isField = (f: unknown): f is LayoutField => typeof f === 'string'
const SETTINGS = ['extras', 'moveButtons', 'layouts', 'changed']
>>>>>>> REPLACE
<<<<<<< SEARCH
  const settings: Settings = { extras: s.extras === true }
=======
  const settings: Settings = { extras: s.extras === true, ...unknownParts(s, SETTINGS) }
>>>>>>> REPLACE
<<<<<<< SEARCH
      .map((l) => ({ id: l.id as string, name: l.name as string, fields: Array.isArray(l.fields) ? l.fields.filter(isField) : [] }))
=======
      .map((l) => ({ ...l, id: l.id as string, name: l.name as string, fields: Array.isArray(l.fields) ? l.fields.filter(isField) : [] }))
>>>>>>> REPLACE
<<<<<<< SEARCH

export function parseJson(text: string): PlannerData {
=======

const PARTS = ['version', 'lists', 'tasks', 'areas', 'plans', 'fields', 'settings']
/** The parts of the data this version does not know. */
const others = (data: PlannerData): Parts => unknownParts(data, PARTS)

export function parseJson(text: string): PlannerData {
>>>>>>> REPLACE
<<<<<<< SEARCH
  const { lists, tasks, areas, plans, settings } = raw   // consts, so the checks below narrow them
=======
  const { lists, tasks, areas, plans, fields, settings } = raw   // consts, so the checks below narrow them
>>>>>>> REPLACE
<<<<<<< SEARCH
    plans: plans.filter((r) => has(r, ['name', 'start', 'end'])).map(cleanPlan),
    settings: cleanSettings(settings),   // extras, plus layouts when the file has them
  }
=======
    plans: plans.filter((r) => has(r, ['name', 'start', 'end'])).map(cleanPlan),
    ...(Array.isArray(fields) && { fields: fields.filter((r) => has(r, ['name', 'type'])).map(cleanField) }),
    settings: cleanSettings(settings),   // extras, plus layouts when the file has them
    ...unknownParts(raw, PARTS),
  }
>>>>>>> REPLACE
<<<<<<< SEARCH
    settings: mergeSettings(mine.settings, theirs.settings)
  }
}

=======
    ...((mine.fields ?? theirs.fields) && { fields: mergeRecords(mine.fields ?? [], theirs.fields ?? []) }),
    settings: mergeSettings(mine.settings, theirs.settings),
    ...mergeUnknown(others(mine), others(theirs)),
  }
}

/** The parts with no change times as `data` has them, so merging in Claude's copy never replaces the person's own. */
export function ownParts(data: PlannerData): Pick<PlannerData, 'settings'> {
  return { ...plainParts(others(data)), settings: data.settings }
}

>>>>>>> REPLACE
<<<<<<< SEARCH
    plans: backup.plans.map(p => touch({ ...p }, now))
=======
    plans: backup.plans.map(p => touch({ ...p }, now)),
    ...(backup.fields && { fields: backup.fields.map(f => touch(f, now)) }),
    ...touchUnknown(others(backup), now),
>>>>>>> REPLACE
<<<<<<< SEARCH
  const liveTasks = live(data.tasks)
  const taskRows = liveTasks.map(task => {
=======
  const liveTasks = live(data.tasks)
  const fields = liveFields(data)
  const taskRows = liveTasks.map(task => {
>>>>>>> REPLACE
<<<<<<< SEARCH
      task.completedAt || ''
=======
      task.completedAt || '',
      ...fields.map(f => valueText(f, task.custom?.[f.id])),
>>>>>>> REPLACE
<<<<<<< SEARCH
  return toCsv(CSV_HEADER, taskRows)
=======
  return toCsv([...CSV_HEADER, ...fields.map(f => f.name)], taskRows)
>>>>>>> REPLACE
```
