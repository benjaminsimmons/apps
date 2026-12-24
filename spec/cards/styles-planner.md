# styles-planner.css

**File:** `src/styles-planner.css`
**Tests:** `tests/styles-planner.test.ts`
**Depends on:** none

## Purpose
The look of the Planner's task screen: the add box, task rows, reordering, done and Completed tasks, the details panel, steps and to-dos. Part of the apps' stylesheet: `src/styles.css` pulls this file in with `@import`, so it is compiled with Tailwind 4 like the rest. Split out so each part of the stylesheet is short enough to write in one go.

## Interface
Tailwind CSS. Reply with the CSS in one code block. The file is exactly one `@layer components { … }` block: no `@import`, no `@layer base`, no `tailwind.config`, no `@config`, no `@plugin`.

## Rules
- **layer**: the first line is exactly `@layer components {` and the last line is exactly `}`.
- **add-box**: `.add-task` is `mb-4 flex items-end gap-2`; `.add-task .field` is `flex flex-col`; `.add-task .grow` is `min-w-0 flex-1`; `.add-task label` is `text-xs`; `.add-task select` is `w-auto`.
- **task-list**: `.tasks` is `m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900`; `.tasks:empty` is `hidden`.
- **task-row**: (the round tick is `size-6`, see **tap-size**) `.task` is `grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 border-t border-gray-200 px-3 py-1 first:border-t-0 dark:border-gray-800`. `.task > input[type="checkbox"]` is `col-start-1 row-span-2 row-start-1 size-6 cursor-pointer appearance-none rounded-full border-2 border-gray-500 checked:border-blue-700 checked:bg-blue-700 dark:border-gray-400 dark:checked:border-blue-500 dark:checked:bg-blue-500`. `.task .title` is `col-start-2 row-start-1 min-h-9 justify-start bg-transparent px-0 py-1 text-left font-normal text-gray-900 hover:bg-transparent hover:underline dark:bg-transparent dark:text-gray-100 dark:hover:bg-transparent`. `.task .meta` is `col-start-2 row-start-2 flex flex-wrap items-center gap-x-1 pb-1 text-xs text-gray-600 dark:text-gray-400`. `.task .star` is `col-start-3 row-span-2 row-start-1 min-w-11 bg-transparent p-0 text-xl font-normal text-amber-700 hover:bg-gray-100 dark:bg-transparent dark:text-amber-400 dark:hover:bg-gray-800`.
- **reorder**: Planner's quiet reorder controls (#327 (Planner: reorder tasks by hand and keep the order)). `.reorder-toggle` is `ml-auto rounded-full border border-gray-300 bg-transparent px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 aria-pressed:border-blue-700 aria-pressed:bg-blue-700 aria-pressed:text-white dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800`. `.task .reorder` is `col-start-4 row-span-2 row-start-1 flex flex-col`, in a column of its own after the star, so the star never covers the move buttons; a row that holds them, `.task:has(> .reorder)`, is `grid-cols-[auto_minmax(0,1fr)_auto_auto]`. `.task .reorder .move` and `.task .reorder .move-gap` are `flex h-[22px] min-h-0 w-11 items-center justify-center rounded bg-transparent p-0 text-gray-400 hover:bg-gray-100 hover:text-gray-800 focus-visible:text-gray-800 dark:bg-transparent dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-100`. `.task.moved` is `bg-blue-50 dark:bg-blue-950` (no transition, so the tint shows at once). The general `button` rule's `min-h-11` must not apply to `.move`: hence `min-h-0`, so the pair is 44 pixels in all. `.task button:disabled` and `.task input:disabled` are `cursor-default opacity-60 hover:no-underline`.
- **task-states**: `.task.done .title` is `text-gray-600 line-through dark:text-gray-400`; `.task.selected` is `bg-blue-50 dark:bg-blue-950`; `.repeat` is `inline-flex items-center gap-1`; `.repeat .icon` is `size-3.5`; `.due.overdue` is `font-semibold text-red-700 dark:text-red-400`.
- **completed**: `.completed` is `mt-4`; `.completed > summary` is `flex min-h-11 items-center font-semibold text-gray-700 dark:text-gray-300`; `.completed .tasks` is `mt-2`.
- **detail**: the Task details are a pop-up over the page, never a docked column ("Collapse and shrink tasks doesn't work well. Mayne just pop up a task form that isn't docked") ("Planner: on iPhone, the task details' close button is hidden under the top bar"): `.detail` is `fixed inset-0 z-50 overflow-y-auto bg-white p-4 md:top-6 md:bottom-6 md:mx-auto md:w-[min(48rem,calc(100vw-2rem))] md:rounded-xl md:border md:border-gray-200 md:p-6 md:shadow-2xl md:outline-solid md:outline-[100vmax] md:outline-black/40 dark:bg-gray-900 dark:md:border-gray-800` (no transform, so the full-screen notes inside it can cover the whole screen; the whole screen on a phone, above the top bar and the test banner; on a computer about a page column wide, centred, with the page dimmed around it). `.detail-top` is `sticky -top-4 z-10 -mx-4 -mt-4 mb-2 border-b border-gray-200 bg-white px-4 pt-4 pb-2 md:-top-6 md:-mx-6 md:-mt-6 md:px-6 md:pt-6 dark:border-gray-800 dark:bg-gray-900`, so the title, Close and Delete stay at the top while the fields scroll. `.detail-form > *` is `min-w-0 max-w-full`, so no field is wider than the screen. `.detail-buttons` is `flex flex-wrap gap-2`; `.detail-form` is `mt-4 flex flex-col gap-3`. `.detail-head` is `flex items-center justify-between gap-2` and `.detail-head h2` is `m-0`; `.detail-buttons p` is `m-0 w-full`.
- **notes**: ("The notes section on tasks should auto expand up to a limit") `.notes-box` is `field-sizing-content min-h-24 max-h-[30rem] overflow-y-auto` (it grows with its text to about 20 lines, then scrolls); `.notes-full` is `fixed inset-0 z-[60] flex flex-col gap-3 bg-white p-4 md:p-6 dark:bg-gray-900`; `.notes-full textarea` is `min-h-0 flex-1 resize-none`; `.notes-full .notes-done` is `self-end`.
- **title-box** ("Task text box height should expand and wrap text"): `.title-box` is `field-sizing-content w-full resize-none overflow-hidden`; it has no maximum height.
- **repeat-custom** ("Add a custom repeat schedule eg  every x days. Or every mon wed fri"): `.repeat-custom` is `flex flex-col gap-2`; `.repeat-every` is `flex items-center gap-2`; `.repeat-every input` is `w-20`; `.repeat-every select` is `w-auto`; `.repeat-days` is `flex flex-wrap gap-x-4 gap-y-1`.
- **area-groups**: ("Allow lists to be grouped for example I may want to have a group called archive where I put this in so they're off the screen but I can restore them into an active group") `.sidebar h3` is `mt-3 mb-1 px-3 text-xs font-semibold tracking-wide text-gray-600 uppercase dark:text-gray-400`; `.sidebar .archive > summary` is `mt-3 flex min-h-11 cursor-pointer items-center px-3 text-sm font-semibold text-gray-600 dark:text-gray-400`; `.areas label.archived` is `mb-0 text-sm font-normal`.
- **check-rows**: steps and to-dos sit on one row each: `.steps ul` is `m-0 list-none p-0`; `.todo-items` is `m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900` (a panel, like the bookings); `.steps li` is `flex min-h-11 items-center gap-3`; `.todo-items li` is `flex min-h-11 items-center gap-3 border-t border-gray-200 px-3 first:border-t-0 dark:border-gray-800`; `.todo-items li button` (the to-do's Delete) is the same quiet button as `.steps li button`; their `label` is `m-0 min-w-0 flex-1 text-base font-normal text-gray-900 dark:text-gray-100`; `.steps li button` is `min-w-11 bg-transparent px-2 text-gray-600 hover:bg-gray-100 dark:bg-transparent dark:text-gray-400 dark:hover:bg-gray-800`; `.todo-items label.done` is `text-gray-600 line-through dark:text-gray-400`.
- **drag**: while reordering, rows can be dragged (#341 (Planner: drag tasks into order, keeping the arrows)): `.task[draggable="true"]` is `cursor-grab active:cursor-grabbing`; `.task.drop-target` is `bg-blue-50 outline-2 -outline-offset-2 outline-blue-500 dark:bg-blue-950`; and in the menu (#339 (Planner: drag lists into order)) `.sidebar li.drop-target` is `rounded-lg outline-2 -outline-offset-2 outline-blue-500`; for steps (#344 (Planner: reorder a task's steps)) `.steps li.drop-target` is `rounded-lg outline-2 -outline-offset-2 outline-blue-500` and `.steps li button.move` is `min-w-8 px-1 text-sm`; a task dragged onto the Focus plan box at the top of the menu ("Planner: drag tasks into a Focus plan") highlights it: `.running-plan.drop-target` is `rounded-lg outline-2 -outline-offset-2 outline-blue-500`.
- **refresh-and-totals**: (#351 (Planner: styles for the Refresh button and the work totals lines)) `.topbar .refresh` is `min-h-9 rounded-full border border-gray-300 bg-transparent px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800`; `.topbar .refresh-note` is `text-sm text-gray-600 dark:text-gray-400`; `.totals` is `mt-3 mb-0 text-sm text-gray-600 dark:text-gray-400`.
- **one-selector**: every rule has exactly one selector. Never join selectors with a comma, even when two rules have the same utilities: write each one out in its own block, as the Shape does.
- **utilities-only**: every `@apply` uses only Tailwind 4 utilities, and there are no colour codes (`#…`, `rgb(`, `hsl(`).
- **find-and-sort** ("Setting page has buttons too big for rename and delete of areas and inconsistent colour"): Add these rules straight before `.areas label.archived`; every other rule stays as it is. Make exactly this edit to the current file and change nothing else in it. The edits that other rules name are already in the file.
  Replace exactly
  ```css
  .areas label.archived {
  ```
  with exactly
  ```css
  .date-box {
    @apply flex items-center gap-2;
  }
  .date-box input {
    @apply min-w-0 flex-1;
  }
  .areas li {
    @apply flex flex-wrap items-center gap-2 border-t border-gray-200 py-2 first:border-t-0 dark:border-gray-800;
  }
  .areas li button {
    @apply min-h-9 px-3 text-sm;
  }
  .area-rename {
    @apply contents;
  }
  .area-rename input {
    @apply min-w-0 flex-1 basis-full sm:basis-0;
  }
  .running-plan .plan-link {
    @apply flex-wrap;
  }
  .running-plan .plan-facts {
    @apply w-full pl-8 text-xs text-gray-600 dark:text-gray-400;
  }
  .head-buttons {
    @apply flex flex-wrap justify-end gap-2;
  }
  .meta .plan-name {
    @apply ml-auto max-w-full truncate text-right font-medium;
  }
  .planned-tools {
    @apply mb-4 flex flex-wrap items-end gap-3;
  }
  .planned-tools .field {
    @apply min-w-0 flex-1 basis-40;
  }
  .task-group h2 {
    @apply mt-4 mb-2 text-base;
  }
  .day-picker {
    @apply mb-4 rounded-xl border border-gray-200 p-3 dark:border-gray-800;
  }
  .day-picker .tasks {
    @apply max-h-[50vh] overflow-y-auto;
  }
  .pick-row {
    @apply flex min-h-11 items-center gap-3 border-t border-gray-200 px-3 py-1 first:border-t-0 dark:border-gray-800;
  }
  .pick-row label {
    @apply m-0 min-w-0 flex-1 text-base font-normal text-gray-900 dark:text-gray-100;
  }
  .pick-title {
    @apply min-w-0 flex-1;
  }
  .pick-facts {
    @apply block text-xs text-gray-600 dark:text-gray-400;
  }
  .pick-row button {
    @apply min-h-9 shrink-0 px-3 text-sm;
  }
  .select-open {
    @apply mt-3;
  }
  .select-tools {
    @apply mb-3 flex flex-wrap gap-2;
  }
  .select-actions {
    @apply sticky bottom-0 mt-3 flex flex-wrap items-center gap-2 border-t border-gray-200 bg-white py-3 dark:border-gray-800 dark:bg-gray-900;
  }
  .select-actions p {
    @apply m-0 w-full;
  }
  .select-move {
    @apply flex items-center gap-2;
  }
  .select-move select {
    @apply w-auto max-w-48;
  }
  .areas label.archived {
  ```
- **field-edit**: `.field-edit` is `flex min-w-0 flex-1 basis-full flex-wrap items-center gap-2`; its `input` is `min-w-0 flex-1` and its `textarea` `basis-full`.

- **settings-sections** ("Tidy up the settings page with a menu for different sections", "Make settings a consistent ui"): `.settings-menu ul` is `m-0 flex list-none flex-wrap gap-2 p-0`; `.settings-menu button` is `min-h-9 rounded-full px-3 text-sm`; `.settings-page > section` is `mt-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900`; `.settings-page > section > h2` is `mt-0 scroll-mt-20 focus:outline-none`; `.settings-page > section > form` and `.settings-page > section > section > form`, each its own rule, are `flex flex-col items-start gap-2`.
- **row-priority** ("Set priority on list view"): `.task .meta .row-priority` is `h-6 w-auto min-w-0 rounded border border-gray-300 bg-transparent px-1 py-0 text-xs dark:border-gray-600`, so the drop-down sits small in the row's details line.
- **print** ("Planner: print a list"): an `@media print` block, one selector per rule, hides everything but the page's `.task-view` (the top bar, menu, resizer, panel and `.app-version`), and inside it the list options, filters, add box, totals, a closed Completed, and each row's move buttons, star and priority drop-down; the page is white with black text at full width, and a task row is not split across pages.
- **list-colours** ("Planner: a colour theme for each list"): for each of the seven colours, `.task-view[data-colour="<c>"] > h1` is `text-<c>-700 dark:text-<c>-300`, `.task-view[data-colour="<c>"] .tasks` is `border-t-4 border-t-<c>-500`, and `.sidebar a[data-colour="<c>"] > .icon` is `text-<c>-600 dark:text-<c>-400`, each written out in full.
- **sprint-plans** ("Have a sprint planning mode"): `.sprint-plans` is a column with a small gap; each `.sprint-plan` is a rounded, bordered box whose `summary` is a bold row with its `.count` at the far right; `.sprint-plan.drop-target` and `.sprint-off.drop-target` have the blue drop outline (as separate rules); `.sprint-off` is a rounded, dashed box in small grey text; `.sprint-toggle[aria-pressed="true"]` is blue with white text.
- **grid-cells** ("Grid view should allow in place editing of data"): in `.search-grid`, headers do not wrap; text boxes in cells are `min-h-9 min-w-36 px-2 py-1 text-sm`; selects `min-h-9 w-auto min-w-28 px-2 py-1 text-sm`; `.grid-title` is a flex row, at least `min-w-64`, with a small title box and a small Open button.
- **grid-page** ("Grid view fills the page from the left, and the left panel can collapse"): `.planner-main:has(.search-grid)` has no maximum width, so a grid page fills the width from the left; `.search-grid` scrolls inside itself (`max-h-[calc(100vh-7rem)] max-w-full overflow-auto`, rounded with a border) and its header cells stick to its top. `.panel-hide` and `.panel-show` show only on a computer; under `.planner.panel-hidden`, `:where(.sidebar)` and `:where(.list-resizer)` are hidden on a computer and `:where(.planner-body)` has one column, `:where()` keeping those rules out of the base stylesheet's tests.
- **review** ("Planner: build reviews open as a short, structured page"): the review page has bordered parts, two columns where `review-columns` is used, colour and words for the suggestion and each check, lists and tables that never run off the side, and `.review-answer` kept at the bottom of the window; `.work-waiting` titles look like links, so Review is the one button.
- **waiting** ("Show what Claude is waiting for me to review and approve"): `.waiting-tasks` is an unbulleted column with gaps; `.waiting-task` a wrapping flex row in a rounded bordered box; `.waiting-list` small grey text; `.waiting-buttons` pushed right; `.waiting-ask` a full-width column; `.task .meta .waiting` an amber badge (`bg-amber-100 text-amber-900`, dark `bg-amber-900 text-amber-100`).
- **sprint-pick**: the Plan a sprint page's styles ("Planner: give the Plan a sprint page a proper layout on the phone"): the source summary in a bordered box, a small grey size line, the filters as one segmented row with the pressed one shaded and bold, divided rows with no bullets, a one-line truncated title, and outlined pill move buttons at least 44 pixels high.

## Shape
These rules written out in full, then every other rule above in the same form, in the order of the Rules:
```css
@layer components {
  .task[draggable="true"] {
    @apply cursor-grab active:cursor-grabbing;
  }
  .task.drop-target {
    @apply bg-blue-50 outline-2 -outline-offset-2 outline-blue-500 dark:bg-blue-950;
  }
  .topbar .refresh {
    @apply min-h-9 rounded-full border border-gray-300 bg-transparent px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800;
  }
  .topbar .refresh-note {
    @apply text-sm text-gray-600 dark:text-gray-400;
  }
  .totals {
    @apply mt-3 mb-0 text-sm text-gray-600 dark:text-gray-400;
  }
  .sidebar li.drop-target {
    @apply rounded-lg outline-2 -outline-offset-2 outline-blue-500;
  }
  .steps li.drop-target {
    @apply rounded-lg outline-2 -outline-offset-2 outline-blue-500;
  }
  .steps li button.move {
    @apply min-w-8 px-1 text-sm;
  }
  .task .reorder .move {
    @apply flex h-[22px] min-h-0 w-11 items-center justify-center rounded bg-transparent p-0 text-gray-400 hover:bg-gray-100 hover:text-gray-800 focus-visible:text-gray-800 dark:bg-transparent dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-100;
  }
  .task .reorder .move-gap {
    @apply flex h-[22px] min-h-0 w-11 items-center justify-center rounded bg-transparent p-0 text-gray-400 hover:bg-gray-100 hover:text-gray-800 focus-visible:text-gray-800 dark:bg-transparent dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-100;
  }
  .task button:disabled {
    @apply cursor-default opacity-60 hover:no-underline;
  }
  .task input:disabled {
    @apply cursor-default opacity-60 hover:no-underline;
  }
  .detail {
    @apply fixed inset-0 z-50 overflow-y-auto bg-white p-4 md:top-6 md:bottom-6 md:mx-auto md:w-[min(48rem,calc(100vw-2rem))] md:rounded-xl md:border md:border-gray-200 md:p-6 md:shadow-2xl md:outline-solid md:outline-[100vmax] md:outline-black/40 dark:bg-gray-900 dark:md:border-gray-800;
  }
  .detail-top {
    @apply sticky -top-4 z-10 -mx-4 -mt-4 mb-2 border-b border-gray-200 bg-white px-4 pt-4 pb-2 md:-top-6 md:-mx-6 md:-mt-6 md:px-6 md:pt-6 dark:border-gray-800 dark:bg-gray-900;
  }
  .detail-form > * {
    @apply min-w-0 max-w-full;
  }
  .detail-head {
    @apply flex items-center justify-between gap-2;
  }
  .detail-head h2 {
    @apply m-0;
  }
  .detail-buttons p {
    @apply m-0 w-full;
  }
  .steps ul {
    @apply m-0 list-none p-0;
  }
  .steps li {
    @apply flex min-h-11 items-center gap-3;
  }
  .steps li label {
    @apply m-0 min-w-0 flex-1 text-base font-normal text-gray-900 dark:text-gray-100;
  }
  .steps li button {
    @apply min-w-11 bg-transparent px-2 text-gray-600 hover:bg-gray-100 dark:bg-transparent dark:text-gray-400 dark:hover:bg-gray-800;
  }
  .todo-items {
    @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
  }
  .todo-items li {
    @apply flex min-h-11 items-center gap-3 border-t border-gray-200 px-3 first:border-t-0 dark:border-gray-800;
  }
  .todo-items li button {
    @apply min-w-11 bg-transparent px-2 text-gray-600 hover:bg-gray-100 dark:bg-transparent dark:text-gray-400 dark:hover:bg-gray-800;
  }
  .todo-items label {
    @apply m-0 min-w-0 flex-1 text-base font-normal text-gray-900 dark:text-gray-100;
  }
  .todo-items label.done {
    @apply text-gray-600 line-through dark:text-gray-400;
  }
}
```
Copy each rule's utilities exactly, in one `@apply` line per selector (a selector with both phone and `md:`/`lg:` utilities puts them all on that one line). Never write a variant into a selector.
- **attachments**: after `.date-box input`: `.attach-box` is `flex flex-col items-start gap-2`; `.attach-box ul` is `m-0 list-disc pl-5`; `.attach-box a` is `break-all`.
- **task-images** ("Planner: show Claude's screenshots on a task"): `.task-images ul` wraps its thumbnails in a row with a gap; `.task-images li` is narrow, small grey text; `.task-image` is a bordered box with no padding; `.task-image img` is at most 6rem high, full width, `object-contain`; `.task-images li > button.secondary` (Remove) has a small gap above it, and `.image-remove` (its question) is a column with a small gap above and between, so its two buttons fit under a narrow thumbnail; `.image-full` covers the whole screen above the page like `.notes-full`, its items in a centred column; `.image-full img` fills the space left, `object-contain`.

## Out of scope
The app shell, the menu and the other apps' rules (they are in `src/styles.css` and its other parts).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  }
  .task .meta .waiting {
=======
  }
  .work-waiting article {
    @apply flex w-full flex-col items-start gap-2;
  }
  .work-waiting article p {
    @apply m-0;
  }
  .work-waiting .link {
    @apply min-h-0 bg-transparent p-0 text-left text-lg font-semibold text-inherit underline hover:bg-transparent dark:bg-transparent dark:text-inherit dark:hover:bg-transparent;
  }
  .review-open {
    @apply inline-flex min-h-11 items-center rounded-lg bg-blue-600 px-4 font-medium text-white no-underline hover:bg-blue-700;
  }
  /* The review page: short parts first, the rest folded away, and the answer always in reach. */
  .review-suggests {
    @apply w-fit rounded bg-gray-100 px-2 py-0.5 text-sm font-medium text-gray-800 dark:bg-gray-800 dark:text-gray-100;
  }
  .review-suggests[data-suggests="approve"] {
    @apply bg-green-100 text-green-900 dark:bg-green-900 dark:text-green-100;
  }
  .review-checks [data-passed="true"] {
    @apply bg-green-100 text-green-900 dark:bg-green-900 dark:text-green-100;
  }
  .review-suggests[data-suggests="send back"] {
    @apply bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100;
  }
  .review-checks [data-passed="false"] {
    @apply bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100;
  }
  .review-page {
    @apply flex max-w-5xl flex-col gap-3;
  }
  .review-part p {
    @apply m-0;
  }
  .review-line p {
    @apply m-0;
  }
  .review-part h3 {
    @apply m-0 text-sm font-semibold;
  }
  .review-columns {
    @apply grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-start gap-3;
  }
  .review-columns > div {
    @apply flex min-w-0 flex-col gap-3;
  }
  .review-part {
    @apply flex min-w-0 flex-col items-start gap-2 rounded-lg border border-gray-200 p-3 dark:border-gray-800;
  }
  .review-fold {
    @apply flex min-w-0 flex-col items-start gap-2 rounded-lg border border-gray-200 p-3 dark:border-gray-800;
  }
  .review-other {
    @apply flex min-w-0 flex-col items-start gap-2 rounded-lg border border-gray-200 p-3 dark:border-gray-800;
  }
  .review-part h2 {
    @apply m-0 text-base font-semibold;
  }
  .review-fold h2 {
    @apply m-0 text-base font-semibold;
  }
  .review-page .review-part ol {
    @apply m-0 w-full list-decimal pl-6;
  }
  .review-page .review-fold ol {
    @apply m-0 w-full list-decimal pl-6;
  }
  .review-page .review-document ol {
    @apply m-0 w-full list-decimal pl-6;
  }
  .review-page .review-part ul {
    @apply m-0 w-full list-disc pl-6;
  }
  .review-page .review-fold ul {
    @apply m-0 w-full list-disc pl-6;
  }
  .review-page .review-document ul {
    @apply m-0 w-full list-disc pl-6;
  }
  .review-page .review-part .review-points {
    @apply list-none pl-0;
  }
  .review-page .review-fold .review-checks {
    @apply list-none pl-0;
  }
  .review-page .review-fold .task-images ul {
    @apply list-none pl-0;
  }
  .review-points > li {
    @apply border-t border-gray-200 py-2 first:border-t-0 dark:border-gray-800;
  }
  .review-checks > li {
    @apply border-t border-gray-200 py-2 first:border-t-0 dark:border-gray-800;
  }
  .review-checks > li {
    @apply flex items-center justify-between gap-3;
  }
  .review-checks [data-passed] {
    @apply rounded px-2 text-sm font-medium;
  }
  .review-fold {
    @apply p-0;
  }
  .review-fold h2 {
    @apply w-full;
  }
  .review-fold h2 button {
    @apply w-full;
  }
  .review-fold h2 button {
    @apply justify-start border-0 bg-transparent text-left dark:bg-transparent;
  }
  .review-fold-body {
    @apply w-full min-w-0 px-3 pb-3;
  }
  .review-document {
    @apply flex min-w-0 flex-col gap-1;
  }
  .review-document h3 {
    @apply mt-3 font-semibold;
  }
  .review-document h4 {
    @apply mt-3 font-semibold;
  }
  .review-document h5 {
    @apply mt-3 font-semibold;
  }
  .review-document h6 {
    @apply mt-3 font-semibold;
  }
  .review-document h3 {
    @apply text-lg;
  }
  .review-document li[data-depth="1"] {
    @apply ml-5;
  }
  .review-document li[data-depth="2"] {
    @apply ml-10;
  }
  .review-document li[data-depth="3"] {
    @apply ml-10;
  }
  .review-line {
    @apply flex flex-wrap items-start justify-between gap-x-3 gap-y-1 py-0.5;
  }
  .review-line > :first-child {
    @apply min-w-0 flex-1 wrap-anywhere;
  }
  .review-page code {
    @apply rounded bg-gray-100 px-1 text-sm dark:bg-gray-800;
  }
  .review-code {
    @apply rounded bg-gray-50 p-2 dark:bg-gray-900;
  }
  .review-code code {
    @apply bg-transparent whitespace-pre-wrap dark:bg-transparent;
  }
  .review-table {
    @apply overflow-x-auto;
  }
  .review-table th {
    @apply border-b border-gray-200 p-2 text-left align-top dark:border-gray-800;
  }
  .review-table td {
    @apply border-b border-gray-200 p-2 text-left align-top dark:border-gray-800;
  }
  .review-page .review-comment-button {
    @apply shrink-0 px-3 text-sm;
  }
  .review-comment-box {
    @apply flex w-full basis-full flex-wrap gap-2;
  }
  .review-comment-box textarea {
    @apply w-full;
  }
  .review-other textarea {
    @apply w-full scroll-mb-28;
  }
  .review-comment {
    @apply w-full basis-full text-sm font-medium text-blue-800 dark:text-blue-200;
  }
  .review-answer {
    @apply sticky bottom-0 z-10 flex flex-wrap items-center gap-2 border-t border-gray-200 bg-gray-50 py-3 dark:border-gray-800 dark:bg-gray-950;
  }
  .task .meta .waiting {
>>>>>>> REPLACE
```
