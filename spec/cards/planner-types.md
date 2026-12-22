# planner types.ts

**File:** `src/planner/types.ts`
**Tests:** `tests/planner-types.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`

## Purpose
The data types for the Planner app. Types only: no values, no functions.

## Interface
```ts
import type { Rec } from '../shared/records.ts'
import type { DateString } from '../shared/dates.ts'

/** A calendar day written YYYY-MM-DD, declared once in `src/shared/dates.ts` and passed on here. */
export type { DateString }

/** How a task comes back after it is completed. */
export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly' | 'custom'

/** A custom repeat: every so many days, weeks, months or years, and for weeks the days it falls on. */
export interface RepeatRule {
  /** A whole number, 1 to 99. */
  every: number
  unit: 'days' | 'weeks' | 'months' | 'years'
  /** For weeks only: the weekdays, 1 Monday to 7 Sunday, in order. Left out or empty means the date's own weekday. */
  days?: number[]
}

/** Used only when the planning extras are switched on. '' means no priority. */
export type Priority = '' | 'high' | 'medium' | 'low'
/** A task's size: H more than four hours, M one to four hours, L under an hour. */
export type Size = 'H' | 'M' | 'L'

export interface Step {
  id: string
  title: string
  done: boolean
}

export interface PlannerList extends Rec {
  name: string
  /** The area the list belongs to, or null. */
  areaId: string | null
  /** Its place among the live lists, 1 first; left out until the lists are put in order. */
  rank?: number
  /** The task layout this list's tasks open with, or null; left out until one is picked. */
  layoutId?: string | null
  /** How the list's page sorts its tasks; null or left out is the user's own order. */
  sort?: ListSort | null
}

/** The ways a list can be sorted, other than the user's own order. */
export type ListSort = 'due' | 'importance' | 'title' | 'added'

export interface Task extends Rec {
  listId: string
  title: string
  done: boolean
  important: boolean
  /** The day the task was once added to My Day by hand. My Day now shows the tasks due today, so the screens ignore it; kept so older files and Claude's copy still load. */
  myDay: DateString | null
  due: DateString | null
  /** When to be reminded, written YYYY-MM-DDTHH:MM in local time, or null. */
  remind: string | null
  repeat: Repeat
  /** How a `custom` repeat comes back; left out for every other repeat. */
  repeatRule?: RepeatRule
  notes: string
  steps: Step[]
  priority: Priority
  /** The Focus plan the task is part of, or null. */
  focusId: string | null
  /** ISO time the task was added. */
  createdAt: string
  /** ISO time the task was completed, or null. */
  completedAt: string | null
  /** Its place among the open tasks of its list, 1 first; left out until the task is moved. */
  rank?: number
  /** The check that says the task is finished, such as "tests pass"; left out when there is none. */
  doneWhen?: string
  /** How big the task is: H more than four hours, M one to four, L under an hour; left out when not sized. */
  estimate?: Size
  /** The AI tokens the task is expected to use; left out when not estimated. */
  tokenEstimate?: number
  /** The AI tokens the task really used, filled in when it is finished; left out until then. */
  tokensActual?: number
  /** The task's place in Important, 1 first; separate from its place in its own list. */
  importantRank?: number
}

/** A group of lists, such as Home or Work. */
export interface Area extends Rec {
  name: string
  /** True when the area is archived: its lists fold away at the bottom of the side panel and their tasks show only on their own list's page. Left out when not archived. */
  archived?: boolean
  /** Its place among the live areas in the menu and in Settings, 1 first; areas without one come after. Left out until the areas are put in order ("Areas for grouping lists should be sortable"). */
  rank?: number
}

/** A short plan: a goal, the dates it runs, and the tasks picked for it. */
export interface FocusPlan extends Rec {
  name: string
  goal: string
  start: DateString
  end: DateString
  finished: boolean
  /** The list this plan is the sprint for, when Claude's planner command set one. Optional. */
  listId?: string | null
}

/** A field Task details can show or hide. */
export type LayoutField = 'list' | 'due' | 'remind' | 'repeat' | 'notes' | 'doneWhen' | 'priority' | 'focus' | 'size' | 'tokens' | 'steps'

/** A named set of the fields Task details shows, such as "Checklist" with Notes and Steps. */
export interface TaskLayout {
  id: string
  name: string
  fields: LayoutField[]
}

export interface Settings {
  /** Shows areas, priorities and Focus plans. */
  extras: boolean
  /** Shows Move up and Move down buttons on list tasks and steps, for anyone who cannot drag; left out (off) until switched on. */
  moveButtons?: boolean
  /** The task layouts, in the order they were made; left out until one is made. */
  layouts?: TaskLayout[]
  /** When each part last changed: `extras`, `moveButtons`, and `layout:<id>` for each task layout, deleted ones too. The newest of each wins when two copies are merged. */
  changed?: Record<string, string>
}

export interface PlannerData {
  version: 1
  lists: PlannerList[]
  tasks: Task[]
  areas: Area[]
  plans: FocusPlan[]
  settings: Settings
}
```

## Rules
- **types-only**: the file contains exactly the declarations above, with their comments, and nothing else.
- **task-fields**: `Task` has every optional field above, `importantRank` included (#343 (Planner: drag starred tasks into their own order in Important)); `tests/planner-types.test.ts` fails to compile without one.
- **find-and-sort** ("Planner: sort a list by due date, importance, title or date added"): A list remembers how it is sorted. Make exactly this edit to the current file and change nothing else in it. The edits that other rules name are already in the file.
  Replace exactly
  ```tsx
  layoutId?: string | null
}
  ```
  with exactly
  ```tsx
  layoutId?: string | null
  /** How the list's page sorts its tasks; null or left out is the user's own order. */
  sort?: ListSort | null
}

/** The ways a list can be sorted, other than the user's own order. */
export type ListSort = 'due' | 'importance' | 'title' | 'added'
  ```
- **custom-fields**: `FieldType` is `text`, `number`, `date`, `choice` or `check`; `CustomValue` is a string, number or boolean; `CustomField extends Rec` with `name`, `type`, optional `options` and `rank`. `Task.custom` holds a task's values by field id, `PlannerData.fields` the fields; both are optional, so older files are unchanged. A `LayoutField` can also be `custom:` and a field's id.
- **sort-more** ("Increase sorting options on all list by various sort orders"): `ListSort` also has `'priority'`, `'focus'` and `` `custom:${string}` ``; `PlannerList` has optional `sortReverse`, left out when not reversed.
- **attachment-type**: `FieldType` also has `'attachment'`; for it, `CustomValue` is the task's folder: its Google Drive link, or its path in the chosen folder. Its comment says so.
- **code-fields** ("Planner: link a task's spec cards and branch"): a task may have `specCards` (spec card names, one per line) and `branch`, both strings left out when there are none; `Settings` may have `repo`, the GitHub repository as `owner/name`, with its change time under `changed.repo`; `LayoutField` includes `'code'`.

- **list-colour** ("Planner: a colour theme for each list"): `PlannerList` has optional `colour?: ListColour | null`, and `ListColour` is `'blue' | 'green' | 'amber' | 'red' | 'purple' | 'teal' | 'pink'`.
- **proposals** ("Let Claude propose a change to settings, layouts or saved searches, which you accept in the app"): `ProposalChange` is a `setting` (`extras` or `moveButtons` with a boolean `value`, or `repo` with a text `value`), a `layout` (`name`, `fields`, optional `layoutId`) or a `search` (`name`, `done`, `groups`, optional `show`, `layoutId`, `searchId`); `Proposal` extends `Rec` with `why` and `change`; `PlannerData` has optional `proposals?: Proposal[]`, left out until one is made.
- **list-show** ("Grid view should be available on all lists"): `PlannerList` has optional `show?: ListShow`, and `ListShow` is `'list' | 'grid'`; left out means the usual list.

- **waiting** ("Show what Claude is waiting for me to review and approve"): `Task` has optional `waiting?: Waiting`, and `Waiting` is `'plan' | 'build'`; left out when nothing waits. `LayoutField` includes `'waiting'`.
- **proposal-by** ("Allow Gemini to alter settings"): `Proposal` has an optional `by?: 'gemini'`, set when Gemini proposed it on Change in bulk; without it Claude did.
- **task-layout** ("Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."): `Task` has optional `layoutId?: string`, the layout it uses in place of its list's; left out to use the list's.

- **task-images** ("Planner: show Claude's screenshots on a task"): `Task` has optional `attachments?: TaskImage[]`, oldest first, left out when there are none. `TaskImage` has `id`, `kind: 'image'`, `data` (a PNG or JPEG data URL of at most 80 KB), `caption` (`''` for none) and `at` (when it was added, an ISO time).
## Out of scope
Functions, constants, classes and default exports.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Rec } from '../shared/records.ts'
import type { DateString } from '../shared/dates.ts'

/** A calendar day written YYYY-MM-DD, declared once in `src/shared/dates.ts` and passed on here. */
export type { DateString }

/** How a task comes back after it is completed. */
export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly' | 'custom'

/** A custom repeat: every so many days, weeks, months or years, and for weeks the days it falls on. */
export interface RepeatRule {
  /** A whole number, 1 to 99. */
  every: number
  unit: 'days' | 'weeks' | 'months' | 'years'
  /** For weeks only: the weekdays, 1 Monday to 7 Sunday, in order. Left out or empty means the date's own weekday. */
  days?: number[]
}

/** Used only when the planning extras are switched on. '' means no priority. */
export type Priority = '' | 'high' | 'medium' | 'low'
/** A task's size: H more than four hours, M one to four hours, L under an hour. */
export type Size = 'H' | 'M' | 'L'

/** The types of field a person can add to every task. `choice` is a drop-down, `check` a check box. */
export type FieldType = 'text' | 'number' | 'date' | 'choice' | 'check' | 'link' | 'attachment'
/** What a custom field holds: text, a number, a day written YYYY-MM-DD, the option chosen, true for a ticked box, or for an attachment the link or path of the task's folder of files. */
export type CustomValue = string | number | boolean

/** A field the person made, shown on every task. Deleting it hides it; the tasks keep their values. */
export interface CustomField extends Rec {
  name: string
  /** Set when the field is made and never changed. A file from a later version can hold other types, which are kept and not shown. */
  type: FieldType
  /** A drop-down's options, in order. */
  options?: string[]
  /** Its place among the fields, 1 first; left out until they are put in order. */
  rank?: number
}

export interface Step {
  id: string
  title: string
  done: boolean
}

export interface PlannerList extends Rec {
  name: string
  /** The area the list belongs to, or null. */
  areaId: string | null
  /** Its place among the live lists, 1 first; left out until the lists are put in order. */
  rank?: number
  /** The task layout this list's tasks open with, or null; left out until one is picked. */
  layoutId?: string | null
  /** How the list's page sorts its tasks; null or left out is the user's own order. */
  sort?: ListSort | null
  /** True when the sort runs the other way; tasks with no value still come last. Left out when not reversed. */
  sortReverse?: boolean
  /** The list's colour, shown on its page and beside its name in the menu; left out when it has none. */
  colour?: ListColour | null
  /** How the list's page shows its tasks; left out for the usual list, `grid` for a table with a column for each field of the list's layout. */
  show?: ListShow
}

/** How a list's page shows its tasks: the usual list, or a grid. */
export type ListShow = 'list' | 'grid'

/** The colours a list can have. */
export type ListColour = 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'teal' | 'pink'

/** The ways a list can be sorted, other than the user's own order: `custom:` and a field's id sorts by that custom field. */
export type ListSort = 'due' | 'importance' | 'title' | 'added' | 'priority' | 'focus' | `custom:${string}`

export interface Task extends Rec {
  listId: string
  title: string
  done: boolean
  important: boolean
  /** The day the task was once added to My Day by hand. My Day now shows the tasks due today, so the screens ignore it; kept so older files and Claude's copy still load. */
  myDay: DateString | null
  due: DateString | null
  /** When to be reminded, written YYYY-MM-DDTHH:MM in local time, or null. */
  remind: string | null
  repeat: Repeat
  /** How a `custom` repeat comes back; left out for every other repeat. */
  repeatRule?: RepeatRule
  notes: string
  steps: Step[]
  priority: Priority
  /** The Focus plan the task is part of, or null. */
  focusId: string | null
  /** ISO time the task was added. */
  createdAt: string
  /** ISO time the task was completed, or null. */
  completedAt: string | null
  /** Its place among the open tasks of its list, 1 first; left out until the task is moved. */
  rank?: number
  /** The check that says the task is finished, such as "tests pass"; left out when there is none. */
  doneWhen?: string
  /** How big the task is: H more than four hours, M one to four, L under an hour; left out when not sized. */
  estimate?: Size
  /** The AI tokens the task is expected to use; left out when not estimated. */
  tokenEstimate?: number
  /** The AI tokens the task really used, filled in when it is finished; left out until then. */
  tokensActual?: number
  /** The names of the task's spec cards in `spec/cards/`, one per line; left out when there are none ("Planner: link a task's spec cards and branch"). */
  specCards?: string
  /** The git branch the task's work is on; left out when there is none. */
  branch?: string
  /** The task's place in Important, 1 first; separate from its place in its own list. */
  importantRank?: number
  /** The task's custom field values, by field id; left out when there are none. Values of deleted fields stay. */
  custom?: Record<string, CustomValue>
  /** What Claude is waiting for Ben to do with the task: approve its plan, or check its build; left out when nothing is waiting. */
  waiting?: Waiting
  /** The task layout this task's details, row and grid cells use, chosen in Task details; left out to use its list's layout. */
  layoutId?: string
}

/** What a task waits for Ben to do: `plan` a plan to approve, `build` a build to check. */
export type Waiting = 'plan' | 'build'

/** A group of lists, such as Home or Work. */
export interface Area extends Rec {
  name: string
  /** True when the area is archived: its lists fold away at the bottom of the side panel and their tasks show only on their own list's page. Left out when not archived. */
  archived?: boolean
  /** Its place among the live areas in the menu and in Settings, 1 first; areas without one come after. Left out until the areas are put in order ("Areas for grouping lists should be sortable"). */
  rank?: number
}

/** A short plan: a goal, the dates it runs, and the tasks picked for it. */
export interface FocusPlan extends Rec {
  name: string
  goal: string
  start: DateString
  end: DateString
  finished: boolean
  /** The list this plan is the sprint for, when Claude's planner command set one. Optional. */
  listId?: string | null
}

/** A field Task details can show or hide; `custom:` and its id for a custom field. */
export type LayoutField = `custom:${string}` | 'list' | 'due' | 'remind' | 'repeat' | 'notes' | 'doneWhen' | 'waiting' | 'priority' | 'focus' | 'size' | 'tokens' | 'code' | 'steps'

/** A named form: the fields Task details shows, in that order after the title, such as "Checklist" with Notes and Steps. */
export interface TaskLayout {
  id: string
  name: string
  fields: LayoutField[]
}

export interface Settings {
  /** Shows areas, priorities and Focus plans. */
  extras: boolean
  /** Shows Move up and Move down buttons on list tasks and steps, for anyone who cannot drag; left out (off) until switched on. */
  moveButtons?: boolean
  /** The task layouts, in the order they were made; left out until one is made. */
  layouts?: TaskLayout[]
  /** The repository (GitHub `owner/name` or an Azure DevOps address) a task's spec cards and branch link to, as `owner/name`; left out until set. */
  repo?: string
  /** When each part last changed: `extras`, `moveButtons`, `repo`, and `layout:<id>` for each task layout, deleted ones too. The newest of each wins when two copies are merged. */
  changed?: Record<string, string>
}

/** Which tasks an advanced search looks at: open ones, done ones, or both. */
export type SearchDone = 'open' | 'done' | 'all'

/** One condition of an advanced search: a field (a built-in key such as `due`, or `custom:` and a field's id) and what it must hold.
 * Text uses `text` (contains); dates and numbers `from` and `to` (between, either end may be left out); drop-downs, lists, areas, plans and priority `values` (any of); check boxes and Starred `yes`. */
export interface Condition {
  id: string
  field: string
  text?: string
  from?: string
  to?: string
  values?: string[]
  yes?: boolean
}

/** A saved advanced search. A task matches when it matches every condition of any group. */
export interface SavedSearch extends Rec {
  name: string
  done: SearchDone
  groups: Condition[][]
  /** How the results show; a list when left out. */
  show?: 'list' | 'grid'
  /** The layout whose fields the grid shows as columns. */
  layoutId?: string | null
}

/** A change Claude proposes to a setting, a task layout or a saved search, made only when the person presses Accept
 * ("Let Claude propose a change to settings, layouts or saved searches, which you accept in the app").
 * A layout or search with `layoutId` or `searchId` changes that one; without, it is added. */
export type ProposalChange =
  | { kind: 'setting'; setting: 'extras' | 'moveButtons'; value: boolean }
  | { kind: 'setting'; setting: 'repo'; value: string }
  | { kind: 'layout'; name: string; fields: LayoutField[]; layoutId?: string }
  | { kind: 'search'; name: string; done: SearchDone; groups: Condition[][]; show?: 'list' | 'grid'; layoutId?: string | null; searchId?: string }

/** One proposal: the change, and the reason for it. Accepted and dismissed ones are marked deleted.
 * `by` is `'gemini'` for one Gemini suggested on Change in bulk ("Allow Gemini to alter settings"); without it, Claude proposed it. */
export interface Proposal extends Rec {
  why: string
  by?: 'gemini'
  change: ProposalChange
}

export interface PlannerData {
  version: 1
  lists: PlannerList[]
  tasks: Task[]
  areas: Area[]
  plans: FocusPlan[]
  /** The custom fields; left out until one is made. */
  fields?: CustomField[]
  /** The saved advanced searches; left out until one is saved. */
  searches?: SavedSearch[]
  /** The changes Claude proposes, from Claude's copy; left out until one is made. */
  proposals?: Proposal[]
  settings: Settings
}
```
