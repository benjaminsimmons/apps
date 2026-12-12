# Exercise planner: build plan for #261 (Exercise planner and tracker app)

This file holds what the Exercise planner's cards cannot say for themselves: where they go in the build queue,
the replacement text for the shared cards and tests it touches, and the decisions made where the backlog item
left a choice open. Every replacement below is written against the versions on branch `menu-planner`, so it
applies once the Menu planner is merged.

**Applied on branch `exercise-planner`:** the queue lines, and the changes to `App.md`, `home-Launcher.md`,
`styles.md`, `DESIGN.md` and their tests, merged into the versions that now hold the shared parts. The exercise
cards were then rewritten to use `src/shared` (dates, `TopBar`, `SettingsView`, `persist`, `SaveState`).

## Lines to add to `spec/queue.txt`

Insert these 37 lines straight after `menu-MenuApp.md` and before `home-Launcher.md`. The existing lines after
them (`home-Launcher.md`, `styles.md`, `edition.md`, `driveSignIn.md`, `App.md`) stay where they are; replace
the text of `home-Launcher.md`, `styles.md` and `App.md` (and their tests) with the versions in this file so
those three are rebuilt with the fourth app.

```
exercise-types.md
exercise-format.md
exercise-starter.md
exercise-library.md
exercise-plans.md
exercise-planItems.md
exercise-templates.md
exercise-log.md
exercise-progress.md
exercise-views.md
exercise-draft.md
exercise-transfer.md
exercise-persist.md
exercise-useExercise.md
exercise-actions.md
exercise-ExerciseTopBar.md
exercise-ExerciseNav.md
exercise-LogForm.md
exercise-TodayView.md
exercise-PlansView.md
exercise-PlanItemForm.md
exercise-PlanEditor.md
exercise-PlanTools.md
exercise-DraftPlan.md
exercise-TemplatesView.md
exercise-ExerciseForm.md
exercise-LibraryView.md
exercise-TrendLine.md
exercise-ExercisePage.md
exercise-ExerciseTools.md
exercise-ProgressView.md
exercise-TypesView.md
exercise-ExerciseTransferView.md
exercise-ExerciseSettingsView.md
exercise-ExerciseGuideView.md
exercise-ExerciseHowItWorksView.md
exercise-ExerciseApp.md
```

Every card's tests import only cards earlier in this list (checked by script). The shared helper
`tests/exercise-fixtures.ts` is imported by most tests as `./exercise-fixtures.ts`, so the builder sends it.

## `spec/cards/App.md`: changes

Apply each change to the `menu-planner` version; everything not named here stays as it is.

- **Depends on**: add `src/exercise/ExerciseApp.tsx` after `src/menu/MenuApp.tsx`.
- **Purpose**: unchanged.
- **pages** rule, replace with:
  `- **pages**: route app `planner` shows `PlannerApp`; `trip` shows `TripApp`; `menu` shows `MenuApp`; `exercise` shows `ExerciseApp`; `privacy` shows `PrivacyPage`; anything else shows `Launcher`.`
- New rule straight after **menu-props**:
  `- **exercise-props**: `ExerciseApp` gets the same `store`, `route`, `canUseFolder`, `onUseBrowser`, `onUseFolder`, `onUseDrive`, `geminiKey`, `onGeminiKey`, `go` and `fetchFn` as `MenuApp`, and nothing else. It keeps its own file, `exercise.json`, in the chosen storage, so it shares the storage choice and the Gemini key with the other apps but never their data.`
- **title** rule, replace with:
  `- **title**: an effect sets `document.title` to `Planner` for the Planner, `Trip planner` for the Trip planner, `Menu planner` for the Menu planner, `Exercise planner` for the Exercise planner, `Privacy` for the privacy page, and `Apps` otherwise. In the test version (`EDITION.test`) the title starts with `EDITION.label + ' - '`, for example `Test version - Planner`.`
- **drive-shown** rule, replace with:
  `- **drive-shown**: `PlannerApp`, `TripApp`, `MenuApp` and `ExerciseApp` get `onUseDrive`, so each Settings page shows `Use Google Drive`.`
- **imports** rule: add the line `` `import { ExerciseApp } from './exercise/ExerciseApp.tsx'`, `` straight after the `MenuApp` line.
- **Shape**, the title line, replace with:
  ```tsx
  const name = route.app === 'planner' ? 'Planner' : route.app === 'trip' ? 'Trip planner' : route.app === 'menu' ? 'Menu planner' : route.app === 'exercise' ? 'Exercise planner' : route.app === 'privacy' ? 'Privacy' : 'Apps'
  ```
- **Shape**, the page lines, add straight after the `menu` line:
  ```tsx
  else if (route.app === 'exercise') page = <ExerciseApp store={store} route={route} ... />
  ```

## `tests/App.test.tsx`: changes

Rule slugs and test names stay one-to-one: one new test, `exercise-props`, straight after `menu-props`.

- In `it('pages', …)`, add at the end:
  ```ts
      await goTo('#/exercise/guide')
      expect(screen.getByRole('heading', { level: 1, name: 'Exercise planner user guide' })).toBeTruthy()
  ```
- New test straight after `it('menu-props', …)`:
  ```ts
    it('exercise-props', async () => {
      window.localStorage.setItem('apps:menu.json', JSON.stringify({ version: 1, meals: [], weeks: [] }))
      render(<App />)
      await goTo('#/exercise/plans')
      await waitFor(() => expect(screen.getByLabelText('New plan')).toBeTruthy())
      await userEvent.type(screen.getByLabelText('New plan'), 'Gentle mornings')
      await userEvent.click(screen.getByRole('button', { name: 'Make plan' }))
      await waitFor(() => expect(window.localStorage.getItem('apps:exercise.json') ?? '').toContain('Gentle mornings'))
      expect(window.localStorage.getItem('apps:menu.json') ?? '').not.toContain('Gentle mornings')
      await waitFor(() => expect(window.location.hash).toMatch(/^#\/exercise\/plans\/.+/))
      await goTo('#/exercise/settings')
      await waitFor(() => expect(screen.getByText('This browser', { selector: 'strong' })).toBeTruthy())
      expect(screen.getByRole('button', { name: 'Use Google Drive' })).toBeTruthy()
    })
  ```
- In `it('title', …)`, add at the end:
  ```ts
      await goTo('#/exercise')
      expect(document.title).toBe('Exercise planner')
  ```

## `spec/cards/home-Launcher.md`: changes

- **apps** rule, replace with:
  `- **apps**: `APPS` is four apps, in this order: name `Planner`, description `To-do lists, My Day, reminders and repeating tasks. Simple enough for everyday jobs; switch on extras for bigger plans.`, href `'#/planner/my-day'`; name `Trip planner`, description `Every booking for a trip in one place, day by day, with a countdown to when you go and a list of what is still to book.`, href `'#/trip'`; name `Menu planner`, description `Your meals and what each one needs, a shopping list sorted by shop and aisle, and a week put in order so food is eaten before its best-before date.`, href `'#/menu'`; and name `Exercise planner`, description `A library of exercises, weekly plans built from them, the sets you do each day, and your progress over time. Starts with a gentle bodyweight plan.`, href `'#/exercise'`.`

## `tests/home-Launcher.test.tsx`: changes

- In `it('apps', …)`, add a fourth entry at the end of the array:
  ```ts
    }, {
      name: 'Exercise planner',
      description: 'A library of exercises, weekly plans built from them, the sets you do each day, and your progress over time. Starts with a gentle bodyweight plan.',
      href: '#/exercise',
  ```
- In `it('cards', …)`, change `toHaveLength(3)` to `toHaveLength(4)`.

## `spec/cards/styles.md`: changes

- **Purpose**: unchanged.
- New rule straight after **menu**:
  `- **exercise**: the Exercise planner's classes, exactly as written out at the end of the Shape (today's exercises, plans, a plan's days, exercises, types, templates, logged sets and progress sit on the same white panel with a line between rows as the bookings; the trend line takes the blue of links and its base line is grey; the doctor reminder is an amber note): `.today-items`, `.today-items li`, `.today-row`, `.today-name`, `.today-target`, `.today-done`, `.caution`, `.log-form`, `.log-form .field`, `.log-set`, `.log-set legend`, `.log-buttons`, `.add-plan`, `.add-plan .field`, `.add-plan .grow`, `.plan-list`, `.plan-list li`, `.plan-list a`, `.plan-list .count`, `.in-use`, `.item-form`, `.item-form .field`, `.plan-week`, `.plan-weekday`, `.plan-weekday h2`, `.plan-items`, `.plan-items li`, `.plan-items .name`, `.plan-items .target`, `.draft-plan`, `.draft-plan > summary`, `.draft-plan[open]`, `.draft-result`, `.draft-items`, `.draft-items li`, `.template-list`, `.template-list li`, `.template-list h2`, `.template-facts`, `.exercise-form`, `.exercise-form .field`, `.exercise-list`, `.exercise-list li`, `.exercise-list a`, `.exercise-list .count`, `.trend`, `.trend-axis`, `.trend-line`, `.trend-dot`, `.trend-summary`, `.log-list`, `.log-list li`, `.log-day`, `.log-sets`, `.progress-list`, `.progress-list li`, `.progress-list h2`, `.type-list`, `.type-list li`, `.type-list .name`, `.type-list .count`, `.type-form`, `.type-form .field`, `.type-measures`, `.type-measures legend`.`
- **Shape**: add a comment line `/* The Exercise planner's own rules, written out in full. */` and this block straight after the Menu planner's last rule (`.date-items input`), still inside `@layer components`:
  ```css
    .today-items {
      @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
    }
    .today-items li {
      @apply border-t border-gray-200 px-3 py-2 first:border-t-0 dark:border-gray-800;
    }
    .today-row {
      @apply flex flex-wrap items-center gap-x-3 gap-y-1;
    }
    .today-name {
      @apply min-w-0 flex-1 font-semibold break-words;
    }
    .today-target {
      @apply text-sm text-gray-600 dark:text-gray-400;
    }
    .today-done {
      @apply w-full text-sm font-semibold text-green-800 dark:text-green-300;
    }
    .caution {
      @apply mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100;
    }
    .log-form {
      @apply mt-2 flex flex-col gap-3 md:max-w-md;
    }
    .log-form .field {
      @apply flex flex-col;
    }
    .log-set {
      @apply m-0 flex flex-wrap gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-800;
    }
    .log-set legend {
      @apply px-1 text-sm font-semibold text-gray-700 dark:text-gray-300;
    }
    .log-buttons {
      @apply flex flex-wrap gap-2;
    }
    .add-plan {
      @apply mb-4 flex items-end gap-2;
    }
    .add-plan .field {
      @apply flex flex-col;
    }
    .add-plan .grow {
      @apply min-w-0 flex-1;
    }
    .plan-list {
      @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
    }
    .plan-list li {
      @apply border-t border-gray-200 first:border-t-0 dark:border-gray-800;
    }
    .plan-list a {
      @apply flex min-h-11 flex-wrap items-center gap-x-3 px-3 text-gray-900 no-underline hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800;
    }
    .plan-list .count {
      @apply ml-auto text-sm text-gray-600 dark:text-gray-400;
    }
    .in-use {
      @apply rounded-full bg-green-100 px-2 text-xs font-semibold text-green-900 dark:bg-green-900 dark:text-green-100;
    }
    .item-form {
      @apply mt-2 flex flex-col gap-3 md:max-w-md;
    }
    .item-form .field {
      @apply flex flex-col;
    }
    .plan-week {
      @apply m-0 list-none p-0;
    }
    .plan-weekday {
      @apply mb-4;
    }
    .plan-weekday h2 {
      @apply mt-4 mb-2 text-base;
    }
    .plan-items {
      @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
    }
    .plan-items li {
      @apply flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 border-t border-gray-200 px-3 py-1 first:border-t-0 dark:border-gray-800;
    }
    .plan-items .name {
      @apply min-w-0 flex-1 font-semibold break-words;
    }
    .plan-items .target {
      @apply text-sm text-gray-600 dark:text-gray-400;
    }
    .draft-plan {
      @apply mt-6 mb-4 rounded-lg border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900;
    }
    .draft-plan > summary {
      @apply flex min-h-11 items-center text-sm font-semibold text-gray-700 dark:text-gray-300;
    }
    .draft-plan[open] {
      @apply flex flex-col gap-3 pb-3;
    }
    .draft-result {
      @apply rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-900 dark:bg-blue-950;
    }
    .draft-items {
      @apply m-0 list-none p-0;
    }
    .draft-items li {
      @apply py-1 break-words;
    }
    .template-list {
      @apply m-0 grid list-none gap-4 p-0;
    }
    .template-list li {
      @apply rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900;
    }
    .template-list h2 {
      @apply mt-0;
    }
    .template-facts {
      @apply text-sm text-gray-600 dark:text-gray-400;
    }
    .exercise-form {
      @apply mt-2 flex flex-col gap-3 md:max-w-md;
    }
    .exercise-form .field {
      @apply flex flex-col;
    }
    .exercise-list {
      @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
    }
    .exercise-list li {
      @apply border-t border-gray-200 first:border-t-0 dark:border-gray-800;
    }
    .exercise-list a {
      @apply flex min-h-11 items-center gap-3 px-3 text-gray-900 no-underline hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800;
    }
    .exercise-list .count {
      @apply ml-auto text-sm text-gray-600 dark:text-gray-400;
    }
    .trend {
      @apply block h-auto w-full max-w-md text-blue-700 dark:text-blue-400;
    }
    .trend-axis {
      @apply stroke-gray-400 dark:stroke-gray-600;
    }
    .trend-line {
      @apply stroke-current stroke-2;
    }
    .trend-dot {
      @apply fill-current;
    }
    .trend-summary {
      @apply text-sm text-gray-700 dark:text-gray-300;
    }
    .log-list {
      @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
    }
    .log-list li {
      @apply flex min-h-11 flex-wrap items-center gap-x-3 border-t border-gray-200 px-3 py-1 first:border-t-0 dark:border-gray-800;
    }
    .log-day {
      @apply w-24 shrink-0 text-sm font-semibold text-gray-700 dark:text-gray-300;
    }
    .log-sets {
      @apply min-w-0 flex-1 break-words;
    }
    .progress-list {
      @apply m-0 grid list-none gap-4 p-0;
    }
    .progress-list li {
      @apply rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900;
    }
    .progress-list h2 {
      @apply mt-0;
    }
    .type-list {
      @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
    }
    .type-list li {
      @apply flex min-h-11 flex-wrap items-center gap-x-3 border-t border-gray-200 px-3 py-1 first:border-t-0 dark:border-gray-800;
    }
    .type-list .name {
      @apply font-semibold;
    }
    .type-list .count {
      @apply min-w-0 flex-1 text-sm text-gray-600 dark:text-gray-400;
    }
    .type-form {
      @apply mt-2 flex flex-col gap-3 md:max-w-md;
    }
    .type-form .field {
      @apply flex flex-col;
    }
    .type-measures {
      @apply m-0 rounded-lg border border-gray-200 p-3 dark:border-gray-800;
    }
    .type-measures legend {
      @apply px-1 text-sm font-semibold text-gray-700 dark:text-gray-300;
    }
  ```

## `tests/styles.test.ts`: changes

- In `it('every class the screens use is styled', …)` nothing changes (the new classes have their own test).
- New test straight after `it('menu', …)`, matching the new **exercise** rule:
  ```ts
    it('exercise', async () => {
      const css = await built()
      for (const s of ['.today-items', '.today-items li', '.today-row', '.today-name', '.today-target', '.today-done', '.caution',
        '.log-form', '.log-form .field', '.log-set', '.log-set legend', '.log-buttons', '.add-plan', '.add-plan .field', '.add-plan .grow',
        '.plan-list', '.plan-list li', '.plan-list a', '.plan-list .count', '.in-use', '.item-form', '.item-form .field', '.plan-week',
        '.plan-weekday', '.plan-weekday h2', '.plan-items', '.plan-items li', '.plan-items .name', '.plan-items .target', '.draft-plan',
        '.draft-plan > summary', '.draft-plan[open]', '.draft-result', '.draft-items', '.draft-items li', '.template-list', '.template-list li',
        '.template-list h2', '.template-facts', '.exercise-form', '.exercise-form .field', '.exercise-list', '.exercise-list li',
        '.exercise-list a', '.exercise-list .count', '.trend', '.trend-axis', '.trend-line', '.trend-dot', '.trend-summary', '.log-list',
        '.log-list li', '.log-day', '.log-sets', '.progress-list', '.progress-list li', '.progress-list h2', '.type-list', '.type-list li',
        '.type-list .name', '.type-list .count', '.type-form', '.type-form .field', '.type-measures', '.type-measures legend']) {
        expect(css, s).toContain(s + ' {')
      }
      expect(block(css, '.plan-items')).toMatch(/border-radius/)
      expect(block(css, '.caution')).toMatch(/--color-amber-50/)
      expect(block(css, '.trend-line')).toMatch(/stroke: currentcolor/i)
      expect(block(css, '.trend')).toMatch(/--color-blue-700/)
      expect(block(css, '.today-name')).toMatch(/overflow-wrap: break-word/)
    })
  ```
  The rule order in `styles.md` puts **exercise** straight after **menu**, so this test sits straight after `it('menu', …)`.

## `spec/design/DESIGN.md`: new section

Add straight after "Layout: Menu planner" and before "Layout: app list and Privacy":

```md
## Layout: Exercise planner

The same frame as the Menu planner: top bar, menu (drawer on a phone), and one main column, so it reads the
same on a phone propped up beside you as on a computer.

- **Top bar**: the menu button (phone only), the name `Exercise planner` as a link to today, the save
  status, and `All apps`.
- **Menu** (`nav.sidebar#exercise-nav`): Today, Plans (with the number of plans), Exercises (with the
  number of exercises) and Progress, then Templates, Exercise types, Import and export, Settings, Guide,
  How it works and All apps.
- **Today**: the day (`Mon 4 Jan`), then today's exercises from every plan in use on one white panel with
  a line between rows. Each row: the exercise's name in bold as a link, its target in small grey text, what
  is already done in green, and a quiet `Log` button. `Log` opens the sets form under that row: a date, one
  bordered box per set with a box per thing counted, then `Add a set`, `Remove last set`, `Save sets` and
  `Cancel`. The amber doctor reminder ends the page.
- **Plans and a plan's page**: an add box like the Menu planner's, then the plans as rows with a green
  `In use` tag and how many days a week. A plan's page: the in-use tick, then one small heading per day
  with its exercises on a panel (name in bold, sets and target in small grey text, a quiet `Remove`), then
  the add-exercise form, then closed `Plan options` and `Change this plan with Gemini` boxes.
- **Gemini draft**: a closed box under the plans list. The draft shows on a pale blue panel with each line
  as `Tuesday: Chair squat: 2 sets of 8 reps`, how many suggestions were left out, and the save and
  `Discard` buttons; the caution line about mistakes and medical advice is always shown.
- **Templates**: one white card per template with its name, description, how many exercises and days, and
  `Use this template`, under the amber doctor reminder.
- **Exercises and an exercise's page**: an add form, then the exercises as rows with their type on the
  right. An exercise's page: its type, how to do it as short paragraphs, then Progress (the trend line and
  its sentence), the sets form, the history on a panel (day in bold, the sets, a quiet `Delete`), and a
  closed `Change this exercise` box.
- **Progress**: one white card per exercise logged, with its name as a link, the trend line and the
  sentence. The trend line is inline SVG in the link blue, with a grey base line and a dot per day; it has
  no numbers of its own, because the sentence beside it says them.
- **Exercise types**: the types as rows (name in bold, what it counts in grey, `Delete` or `Used by 2
  exercises`), then the add form with a tick box per thing it can count.
```

## Decisions made where #261 (Exercise planner and tracker app) left a choice open

Each has a default, already written into the cards, with the reason and the alternative.

- **What a measure is**: a fixed list of four, `reps`, `seconds`, `kilograms` and `kilometres`, each with
  its unit; a set is one row of a log, never a measure.
  Reason: every number the brief names fits, and a fixed list keeps the log form and progress simple.
  Alternative: measures as user data too (names and units typed in).
- **Exercise types are data**: a type is a record with a name and the measures it counts; users add and
  delete them; a type can be deleted only while no exercise uses it; it cannot be renamed.
  Reason: "exercise types are data, not code", with the least surface that keeps logs readable.
  Alternative: allow renaming and changing measures, with old logs kept as typed.
- **Templates ship as data**: one template, "Bodyweight strength, over 50", in `starter.ts`; using it copies
  its types, exercises and plan into the user's data (by id, so using it twice does not duplicate the
  exercises, and the user's own changes to them are kept). The template itself is never changed.
  Reason: "templates are data a user can copy and edit" without a template editor.
  Alternative: let users save their own plans as templates.
- **The starter template**: seven made-up exercises (wall push-up, chair squat, glute bridge, bird dog, calf
  raise, step-up, knee plank), all bodyweight with a wall, chair or step; two sets each on Monday,
  Wednesday and Friday; how-to text written for this app, three short lines each.
  Reason: gentle, no equipment, and rest days between sessions.
  Alternative: a different split, or a walking element.
- **Several plans in use at once**: each plan has an "in use" tick; Today shows every plan in use; a new or
  drafted plan starts in use, a copy starts not in use.
  Reason: a strength plan and a walking plan can run side by side.
  Alternative: exactly one active plan.
- **Plan names need not be unique; exercise and type names must be** (case ignored).
  Reason: exercises are picked by name in forms; plans are opened by link.
  Alternative: unique plan names too.
- **Deleting an exercise** takes it out of every plan and keeps its logged sets (history and backup keep
  them; its page is gone).
  Reason: tidying the library should never lose history.
  Alternative: block deleting an exercise that has logs.
- **Targets are optional per measure**; sets are a whole number from 1 to 20.
  Reason: "as many as you can" is a fair target for a beginner.
  Alternative: require a target for the first measure.
- **Progress is judged by the type's first measure**: the best set of a day is the one with the most reps
  (or longest hold, and so on); the trend line spaces days evenly by entry, not by date, and the same facts
  are always written in a sentence beside it.
  Reason: simple and readable at phone width; the sentence carries the dates.
  Alternative: a time-scaled axis.
- **Gemini draft and adjust**: optional; sends only what the user writes plus the exercise ids, names and
  measures (and, when adjusting, the plan); the reply is checked in code, anything that does not fit is
  left out and counted, and nothing is saved until the user presses save. Adjusting keeps the plan's
  name and replaces its exercises.
  Reason: the brief's "code validates, user reviews before saving".
  Alternative: let Gemini add new exercises to the library.
- **Medical wording**: the guide opens with the doctor check and says the app gives no medical advice; the
  Today and Templates pages and the Gemini box carry a short reminder too.
  Reason: the brief requires it in the guide; repeating it where a plan is chosen or followed costs one line.
  Alternative: the guide only.
- **Backup count**: a restore reports the number of live exercises in the backup.
  Reason: the one number a user would recognise.
  Alternative: report plans.
- **Addresses**: `#/exercise` today, `plans`, `plans/<id>`, `library`, `library/<id>`, `progress`,
  `templates`, `types`, `transfer`, `settings`, `guide`, `how-it-works`. The router needs no change.

## Needs a call before building

Nothing blocks the build. One choice is worth a look:

- **Home page description** for the fourth app (in `home-Launcher.md` above). Default: the text as written.
