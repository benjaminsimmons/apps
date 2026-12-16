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
- **detail-column**: `.planner-body:has(> .detail)` is `lg:grid-cols-[var(--list-width,16rem)_minmax(0,1fr)_var(--detail-width,22rem)]`, so the details panel becomes a third column beside the list on a wide screen.
- **add-box**: `.add-task` is `mb-4 flex items-end gap-2`; `.add-task .field` is `flex flex-col`; `.add-task .grow` is `min-w-0 flex-1`; `.add-task label` is `text-xs`; `.add-task select` is `w-auto`.
- **task-list**: `.tasks` is `m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900`; `.tasks:empty` is `hidden`.
- **task-row**: (the round tick is `size-6`, see **tap-size**) `.task` is `grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 border-t border-gray-200 px-3 py-1 first:border-t-0 dark:border-gray-800`. `.task > input[type="checkbox"]` is `col-start-1 row-span-2 row-start-1 size-6 cursor-pointer appearance-none rounded-full border-2 border-gray-500 checked:border-blue-700 checked:bg-blue-700 dark:border-gray-400 dark:checked:border-blue-500 dark:checked:bg-blue-500`. `.task .title` is `col-start-2 row-start-1 min-h-9 justify-start bg-transparent px-0 py-1 text-left font-normal text-gray-900 hover:bg-transparent hover:underline dark:bg-transparent dark:text-gray-100 dark:hover:bg-transparent`. `.task .meta` is `col-start-2 row-start-2 flex flex-wrap items-center gap-x-1 pb-1 text-xs text-gray-600 dark:text-gray-400`. `.task .star` is `col-start-3 row-span-2 row-start-1 min-w-11 bg-transparent p-0 text-xl font-normal text-amber-700 hover:bg-gray-100 dark:bg-transparent dark:text-amber-400 dark:hover:bg-gray-800`.
- **reorder**: Planner's quiet reorder controls (#327 (Planner: reorder tasks by hand and keep the order)). `.reorder-toggle` is `ml-auto rounded-full border border-gray-300 bg-transparent px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 aria-pressed:border-blue-700 aria-pressed:bg-blue-700 aria-pressed:text-white dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800`. `.task .reorder` is `col-start-3 row-span-2 row-start-1 flex flex-col`. `.task .reorder .move` and `.task .reorder .move-gap` are `flex h-[22px] min-h-0 w-11 items-center justify-center rounded bg-transparent p-0 text-gray-400 hover:bg-gray-100 hover:text-gray-800 focus-visible:text-gray-800 dark:bg-transparent dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-100`. `.task.moved` is `bg-blue-50 dark:bg-blue-950` (no transition, so the tint shows at once). The general `button` rule's `min-h-11` must not apply to `.move`: hence `min-h-0`, so the pair is 44 pixels in all. `.task button:disabled` and `.task input:disabled` are `cursor-default opacity-60 hover:no-underline`.
- **task-states**: `.task.done .title` is `text-gray-600 line-through dark:text-gray-400`; `.task.selected` is `bg-blue-50 dark:bg-blue-950`; `.repeat` is `inline-flex items-center gap-1`; `.repeat .icon` is `size-3.5`; `.due.overdue` is `font-semibold text-red-700 dark:text-red-400`.
- **completed**: `.completed` is `mt-4`; `.completed > summary` is `flex min-h-11 items-center font-semibold text-gray-700 dark:text-gray-300`; `.completed .tasks` is `mt-2`.
- **detail**: `.detail` is `fixed top-14 right-0 bottom-0 z-20 w-full max-w-md overflow-y-auto border-l border-gray-200 bg-white p-4 shadow-xl md:p-6 dark:border-gray-800 dark:bg-gray-900` and, from `lg:`, `lg:sticky lg:top-14 lg:z-auto lg:h-[calc(100vh-3.5rem)] lg:max-w-none lg:self-start lg:shadow-none`. `.detail-buttons` is `flex flex-wrap gap-2`; `.detail-form` is `mt-4 flex flex-col gap-3`. `.detail-head` is `flex items-center justify-between gap-2` and `.detail-head h2` is `m-0`, so the heading lines up with the page's `h1`; `.detail-buttons p` is `m-0 w-full`.
- **check-rows**: steps and to-dos sit on one row each: `.steps ul` is `m-0 list-none p-0`; `.todo-items` is `m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900` (a panel, like the bookings); `.steps li` is `flex min-h-11 items-center gap-3`; `.todo-items li` is `flex min-h-11 items-center gap-3 border-t border-gray-200 px-3 first:border-t-0 dark:border-gray-800`; `.todo-items li button` (the to-do's Delete) is the same quiet button as `.steps li button`; their `label` is `m-0 min-w-0 flex-1 text-base font-normal text-gray-900 dark:text-gray-100`; `.steps li button` is `min-w-11 bg-transparent px-2 text-gray-600 hover:bg-gray-100 dark:bg-transparent dark:text-gray-400 dark:hover:bg-gray-800`; `.todo-items label.done` is `text-gray-600 line-through dark:text-gray-400`.
- **drag**: while reordering, rows can be dragged (#341 (Planner: drag tasks into order, keeping the arrows)): `.task[draggable="true"]` is `cursor-grab active:cursor-grabbing`; `.task.drop-target` is `bg-blue-50 outline-2 -outline-offset-2 outline-blue-500 dark:bg-blue-950`; and in the menu (#339 (Planner: drag lists into order)) `.sidebar li.drop-target` is `rounded-lg outline-2 -outline-offset-2 outline-blue-500`; for steps (#344 (Planner: reorder a task's steps)) `.steps li.drop-target` is `rounded-lg outline-2 -outline-offset-2 outline-blue-500` and `.steps li button.move` is `min-w-8 px-1 text-sm`.
- **refresh-and-totals**: (#351 (Planner: styles for the Refresh button and the work totals lines)) `.topbar .refresh` is `min-h-9 rounded-full border border-gray-300 bg-transparent px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800`; `.topbar .refresh-note` is `text-sm text-gray-600 dark:text-gray-400`; `.totals` is `mt-3 mb-0 text-sm text-gray-600 dark:text-gray-400`.
- **detail-size**: (#345 (Planner: a roomier Task details panel)) `.detail-resizer` is `absolute top-0 bottom-0 right-[var(--detail-width,22rem)] z-30 hidden w-2 translate-x-1 cursor-col-resize touch-none hover:bg-blue-200 focus-visible:bg-blue-300 lg:block dark:hover:bg-blue-900`; `.detail.expanded` is `lg:fixed lg:inset-x-[8vw] lg:top-20 lg:bottom-6 lg:z-50 lg:h-auto lg:max-w-none lg:rounded-xl lg:border lg:shadow-2xl`.
- **one-selector**: every rule has exactly one selector. Never join selectors with a comma, even when two rules have the same utilities: write each one out in its own block, as the Shape does.
- **utilities-only**: every `@apply` uses only Tailwind 4 utilities, and there are no colour codes (`#…`, `rgb(`, `hsl(`).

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
  .detail-resizer {
    @apply absolute top-0 bottom-0 right-[var(--detail-width,22rem)] z-30 hidden w-2 translate-x-1 cursor-col-resize touch-none hover:bg-blue-200 focus-visible:bg-blue-300 lg:block dark:hover:bg-blue-900;
  }
  .detail.expanded {
    @apply lg:fixed lg:inset-x-[8vw] lg:top-20 lg:bottom-6 lg:z-50 lg:h-auto lg:max-w-none lg:rounded-xl lg:border lg:shadow-2xl;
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
  .planner-body:has(> .detail) {
    @apply lg:grid-cols-[var(--list-width,16rem)_minmax(0,1fr)_var(--detail-width,22rem)];
  }
  .detail {
    @apply fixed top-14 right-0 bottom-0 z-20 w-full max-w-md overflow-y-auto border-l border-gray-200 bg-white p-4 shadow-xl md:p-6 lg:sticky lg:top-14 lg:z-auto lg:h-[calc(100vh-3.5rem)] lg:max-w-none lg:self-start lg:shadow-none dark:border-gray-800 dark:bg-gray-900;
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

## Out of scope
The app shell, the menu and the other apps' rules (they are in `src/styles.css` and its other parts).
