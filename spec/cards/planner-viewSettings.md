# planner viewSettings.ts

**File:** `src/planner/viewSettings.ts`
**Tests:** `tests/planner-viewSettings.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/unknownParts.ts`, `src/planner/codeLinks.ts`, `src/planner/lists.ts`

## Purpose
The two settings that show more in Planner: the planning extras and the order buttons; and how the settings, task layouts included, are kept when two devices change them.

## Interface
```ts
export function setExtras(data: PlannerData, on: boolean): PlannerData
export function setMoveButtons(data: PlannerData, on: boolean): PlannerData
export function stampSettings(data: PlannerData, next: PlannerData, now: Date): PlannerData
export function untouched(s: Settings): boolean
export function mergeSettings(mine: Settings, theirs: Settings): Settings
export function setRepo(data: PlannerData, text: string): PlannerData
export function restoreSettings(mine: Settings, backup: Settings, now: Date): Settings
```

## Rules
- **extras**: `setExtras` returns new data with `settings.extras` set to `on`.
- **move-buttons**: `setMoveButtons` returns new data with `settings.moveButtons` set to `on` ("Remove order arrows from steps as they are now sortable").
- **stamp**: `stampSettings` returns `next` with `settings.changed` holding the time of each part that differs from `data`: `extras`, `moveButtons`, and `layout:<id>` for a layout added, changed or deleted. The time is `now`, or one millisecond after that part's time before when that is later (a fast clock on another device). When nothing differs it returns `next` itself. Every action that changes a setting or a task layout goes through it.
- **untouched**: true when there is no `changed`, both settings are off and there are no layouts.
- **merge-settings**: for each setting and each layout, the side with the later time wins; a layout missing on that side was deleted. With equal or no times, a setting that is on stays on and a layout on either side is kept, `mine`'s first. `changed` keeps the later time of each part. Merging the same settings gives the same text, so reading the file again never looks like a change.
- **restore-settings** ("Planner: restoring a backup leaves out its settings if you have changed any setting"): `restoreSettings(mine, backup, now)` stamps every part the backup holds: each key in its `changed`, `layout:<id>` for each of its layouts, `extras` and `moveButtons` when on, and each setting this version does not know. The time is `now`, or one millisecond after `mine`'s time for that part when that is later. It returns `mergeSettings(stamped, mine)`, so the backup's settings and layouts win like its tasks, a part only `mine` has is kept, and a setting the backup has off with no time does not switch off one that is on here. With nothing to stamp it is `mergeSettings(backup, mine)`.
- **never-mutates**: no function changes its input.
- **unknown-settings**: a setting this version does not know is taken from the side that changed it last, by `changed[key]`, or from `theirs` (the saved file) when the times are equal or missing.
- **repo** ("Planner: link a task's spec cards and branch"): `setRepo(data, text)` removes `settings.repo` when the text is blank; otherwise it stores `repoName(text)` (from `./codeLinks.ts`), and throws `PlannerError('Write the repository as owner/name, such as octo-org/planner, or paste its GitHub or Azure DevOps address.')` (from `./lists.ts`) when that is null. `stampSettings` stamps `repo` when it changed, `restoreSettings` stamps it when the backup has one, `untouched` is false when it is set, and `mergeSettings` takes it from the side that set or removed it last (with no times, the side that has it), leaving it out when that side has none.

## Out of scope
The boxes in Settings.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { unknownParts } from './unknownParts.ts'

=======
import { unknownParts } from './unknownParts.ts'
import { PlannerError } from './lists.ts'
import { repoName } from './codeLinks.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
const KNOWN = ['extras', 'moveButtons', 'layouts', 'changed']
=======
/** The GitHub repository for task links, read by `repoName`; blank text removes it ("Planner: link a task's spec cards and branch"). */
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
>>>>>>> REPLACE
<<<<<<< SEARCH
  if ((a.moveButtons === true) !== (b.moveButtons === true)) keys.push('moveButtons')
  if (keys.length === 0) return next
=======
  if ((a.moveButtons === true) !== (b.moveButtons === true)) keys.push('moveButtons')
  if (a.repo !== b.repo) keys.push('repo')
  if (keys.length === 0) return next
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (backup.moveButtons === true) keys.add('moveButtons')
  if (keys.size === 0) return mergeSettings(backup, mine)
=======
  if (backup.moveButtons === true) keys.add('moveButtons')
  if (backup.repo !== undefined) keys.add('repo')
  if (keys.size === 0) return mergeSettings(backup, mine)
>>>>>>> REPLACE
<<<<<<< SEARCH
  return s.changed === undefined && !s.extras && s.moveButtons !== true && (s.layouts ?? []).length === 0
=======
  return s.changed === undefined && !s.extras && s.moveButtons !== true && s.repo === undefined && (s.layouts ?? []).length === 0
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (moveButtons || mine.moveButtons !== undefined) merged.moveButtons = moveButtons
  const [m, t] = [byId(mine), byId(theirs)]
=======
  if (moveButtons || mine.moveButtons !== undefined) merged.moveButtons = moveButtons
  // The repository: the side that set or cleared it last; with no times, the one that has it.
  const repo = pick('repo', mine.repo, theirs.repo, mine.repo ?? theirs.repo)
  if (repo === undefined) delete merged.repo
  else merged.repo = repo
  const [m, t] = [byId(mine), byId(theirs)]
>>>>>>> REPLACE
```
