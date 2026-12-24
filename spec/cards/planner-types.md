# planner types.ts

**File:** `src/planner/types.ts`
**Tests:** `tests/planner-types.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`, `src/planner/workTypes.ts`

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
- **work-order** ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"): `Task` has optional `work?: WorkOrder` and `decisions?: Decision[]`, both imported as types from `./workTypes.ts` and left out when there are none.
- **agents** ("Planner: an Agents page with who does each role, and a Claude running low switch"): `Settings` has an optional `agents: AgentSettings` (from `./workTypes.ts`), written by the Agents page only, never in an agent's copy.
- **coding-with-ai** ("Planner: a setting that turns on coding with AI"): `Settings` has an optional `codingWithAi?: boolean`, after `agents`: the Coding with AI switch, left out until switched, never in an agent's copy; the `changed` doc lists `extras`, `moveButtons`, `repo`, `agents`, `codingWithAi` and `layout:<id>`.
- **sprint-review** ("Planner: a sprint review page for a Focus plan"): `Task` has optional `releaseNote?: string`, straight after `branch`: one sentence on what the task changed for the people who use it, read out at its plan's sprint review, left out when there is none. `FocusPlan` has optional `carried?: string[]`, straight after `listId`: the ids of the tasks still open when the plan was finished, written by `finishPlan` only (`[]` when none were open), left out on a plan never finished and on one finished before Planner kept it.
- **dev-areas**: `Settings.devAreas?: string[]`, the development areas' ids, left out until chosen ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner").

## Out of scope
Functions, constants, classes and default exports.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  /** When each part last changed: `extras`, `moveButtons`, `repo`, `agents`, `codingWithAi`, and `layout:<id>` for each task layout, deleted ones too. The newest of each wins when two copies are merged. */
=======
  /** The areas whose tasks are development work: only they show Start work, and the runner skips work orders on any other.
   * Left out until chosen, when every area counts. Never in an agent's copy ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner"). */
  devAreas?: string[]
  /** When each part last changed: `extras`, `moveButtons`, `repo`, `agents`, `codingWithAi`, `devAreas`, and `layout:<id>` for each task layout, deleted ones too. The newest of each wins when two copies are merged. */
>>>>>>> REPLACE
```
