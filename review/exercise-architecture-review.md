# Exercise planner architecture review

Scope: `src/exercise` compared with `src/menu`, `src/trip`, `src/planner` and `src/shared`, on branch `exercise-planner`. Line counts are approximate. The Menu review is `review/menu-architecture-review.md`.

Summary: the Exercise planner already uses the four pieces moved to `src/shared` after the Menu review (`dates.ts`, `TopBar.tsx`, `SettingsView.tsx`, `persist.ts`), and imports nothing from another app's folder. Two small new duplications are worth fixing now. Everything else is the Menu review's deferred list, repeated a fourth time.

## Must fix

None. The two helpers below moved into `src/shared` (`dayOfWeek` in `dates.ts`, `byName` in `records.ts`) and the five files that wrote them again now use the shared ones, built by Qwen from cards.

## Done on branch exercise-planner

**Weekday-of-a-date helper written three times (one shared `dayOfWeek`)**

Evidence:
- `src/exercise/views.ts:67-69`: `WEEKDAYS[(new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7]`.
- `src/menu/phrase.ts:42-44`: `function weekdayOf(d) { return new Date(d + 'T00:00:00Z').getUTCDay() }` (private, Sunday is 0).
- `src/planner/dates.ts:51-54`: the same `new Date(Date.UTC(y, m - 1, day)).getUTCDay()` as an inline closure inside `nextDate`.
- `src/shared/dates.ts:33-36` (`dayLabel`) also builds the same UTC date and reads `getUTCDay()`, so shared already holds a fourth copy of the idea.
- The Menu review did not list it; Exercise is the third app to need it.

Proposed change: add to `src/shared/dates.ts`:
- `export function dayOfWeek(date: DateString): number` — 0 for Sunday to 6 for Saturday, via `Date.UTC`.
- Importers to change: `src/exercise/views.ts` (`weekdayOf` becomes `WEEKDAYS[(dayOfWeek(date) + 6) % 7]`, keeping the Monday-first mapping local), `src/menu/phrase.ts` (delete the private function, import the shared one), `src/planner/dates.ts` (replace the closure at `:51-54`). `dayLabel` may call it too.
- About 10 lines removed, plus one test in `tests/shared` for the Sunday and Saturday edges.

**Case-insensitive sort by name written five times (one shared `byName`)**

Evidence:
- `src/exercise/views.ts:49`, `:53`, `:57`: `.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))` for types, exercises and plans.
- `src/menu/views.ts:29` (meals) and `src/menu/shopping.ts:51` (items) use the identical comparator; `src/menu/views.ts:91` is the same on bare strings.
- Not in the Menu review. Exercise adds three of the five.

Proposed change: add to `src/shared/records.ts`:
- `export function byName(a: { name: string }, b: { name: string }): number` — `a.name.toLowerCase().localeCompare(b.name.toLowerCase())`.
- Importers to change: `src/exercise/views.ts` (three lines), `src/menu/views.ts:29`, `src/menu/shopping.ts:51`. Use as `.sort(byName)`. The bare-string sort at `src/menu/views.ts:91` stays as it is.
- About 5 lines shorter and one meaning for "sorted by name" instead of five.

## Should fix later

Each item below is already deferred in the Menu review. The Exercise planner repeats it, which makes it the fourth copy for the persistence-adjacent items and the third for the Menu and Trip pairs. Every one strengthens the backlog case; none is cheap enough for now.

**Generic data hook (Exercise is the fourth copy)**
- `src/exercise/useExercise.ts:30-85` is the same load, merge-on-reload, save queue, `run` and `clearMessage` as `src/menu/useMenu.ts:29-85`; only the names and the `ExerciseError` check at `:70` differ. `systemClock` (`:25-27`), `LOAD_FAILED` (`:24`) and the `Change` type are copied again.
- About 55 lines. The shared persist spec now exists, so this is the next easiest of the deferred items. It decides whether data is lost, so it still wants its own review.

**Generic app shell and nav (Exercise is the fourth copy)**
- `src/exercise/ExerciseApp.tsx:60-62,75-77,196-219`: drawer state, Escape handler, backdrop, failed-save banner, dismissable message, known-page check and the clear-message effect. Still uses the `planner`, `planner-body` and `planner-main` classes (`:197,199,208`).
- `src/exercise/ExerciseNav.tsx:19-43`: the same `item()` builder and the same `more` list (Import and export, Settings, Guide, How it works, All apps) as `src/menu/MenuNav.tsx:16-39`.
- About 40 lines of shell and 25 of nav.

**Generic transfer page (Exercise is the fourth copy)**
- `src/exercise/ExerciseTransferView.tsx:13-50` against `src/menu/MenuTransferView.tsx:11-49`: the same pick-file, confirm, restore, report flow. Differences: the noun and the input id `exercise-restore-file`. About 45 lines.

**Generic backup parser helpers and the restore stamp (Exercise is the fourth copy)**
- `src/exercise/transfer.ts:11-215`: the record base check (`id` string, `deleted` boolean or absent, `updatedAt` string) is written out in `isValidType`, `isValidExercise`, `isValidPlan` and `isValidLogEntry`, about 25 lines each, roughly 100 lines in all, against Menu's 130 and Trip's.
- `src/exercise/actions.ts:137-153`: `restore()` stamps every array with `now` and merges it first, the same as `src/menu/actions.ts:80-96` and `src/trip/actions.ts:70-`. This version has four arrays, so the repetition is longer.

**Guide and How it works pages share structure only**
- `src/exercise/ExerciseGuideView.tsx` (80 lines) and `ExerciseHowItWorksView.tsx` (61) use the same `{ heading, paragraphs }` list as Menu and Trip. A shared `TextPage` would save about 10 lines of renderer per page, so about 20 for Exercise.

**Delete-confirm block in the per-item tools**
- `src/exercise/ExerciseTools.tsx:34-41`, `src/menu/MealTools.tsx:37-45` and the planner and trip tools repeat the same "Delete X? / Yes, delete / Keep it" block with the `confirming` state (about 10 lines each). New to this review, not cheap: the wording and the class names are shared but the surrounding forms differ. Worth a small `ConfirmDelete` component when the shell work is done.

**Small local tidy**
- `src/exercise/transfer.ts:3` imports `../exercise/types.ts` instead of `./types.ts`. It resolves to the same file, so it is harmless, but it reads like a cross-app import. One-line fix inside the Exercise folder; no shared file involved.

## Fine as is

**No import from another app's folder**
- Searched `src/exercise` for `../planner`, `../trip` and `../menu`: none. Every import outside the folder goes to `src/shared`.

**Uses the newly shared dates, TopBar, SettingsView and persist**
- Dates: `src/exercise/log.ts:2`, `progress.ts:2`, `views.ts:2`, `TodayView.tsx:2`, `useExercise.ts:4` import from `../shared/dates.ts`; `DateString` is re-exported once at `src/exercise/types.ts:2-5`.
- TopBar: `src/exercise/ExerciseTopBar.tsx:2,11` is a one-line wrapper that fixes the brand, href and `controls`, exactly as `src/menu/MenuTopBar.tsx` and `src/trip/TripTopBar.tsx` do.
- SettingsView: `src/exercise/ExerciseSettingsView.tsx:19` passes `things`, `aiHelp` and `keyInputId`, as `src/menu/MenuSettingsView.tsx` does. The repeated prop interface (`:4-13`) is a typed pass-through, not logic.
- Persist: `src/exercise/persist.ts:7-27` is a spec object plus two one-line wrappers, the shape the Menu review asked for.

**Exercise-only domain code**
- `src/exercise/progress.ts`, `format.ts`, `log.ts`, `planItems.ts`, `plans.ts`, `library.ts`, `templates.ts`, `starter.ts` and `draft.ts` (measures, sets, targets, trend points, starter templates and the Gemini plan-draft prompt and parser). Nothing like them exists in the other apps; `draft.ts` sits beside the shared `askGemini`, the same split as `src/menu/speechAi.ts` and `src/trip/emailRead.ts`.

**`TrendLine.tsx`**
- The only chart in the platform (`src/exercise/TrendLine.tsx`, 20 lines of inline SVG). Nothing to share until a second app draws one.

**`ExerciseError` and `emptyExerciseData` in `src/exercise/types.ts`**
- One-line per-app error class so the Exercise hook catches only its own validation failures (`src/exercise/useExercise.ts:70`), as the Menu review decided for `MenuError` and `TripError`.

**`exportJson`, `mergeData` and the action wrappers**
- `exportJson` is a one-line `JSON.stringify` (`src/exercise/transfer.ts:7-9`), passed to the shared persist spec as `serialise`. `mergeData` (`:229-239`) lists Exercise's four arrays. `src/exercise/actions.ts` follows the `run(change)` pattern with Exercise's own data functions. Same verdict as the Menu review.

**`ExerciseApp.tsx` page switch**
- `src/exercise/ExerciseApp.tsx:78-193` is one branch per page wiring Exercise-specific props, which the shell refactor should leave in place. At 220 lines it is longer than `MenuApp.tsx` (207) only because of the plan and exercise editors.
