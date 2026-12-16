# styles.css

**File:** `src/styles.css`
**Tests:** `tests/styles.test.ts`
**Depends on:** `src/planner/PlannerApp.tsx`, `src/planner/TopBar.tsx`, `src/planner/Sidebar.tsx`, `src/planner/AddTask.tsx`, `src/planner/TaskRow.tsx`, `src/planner/TaskView.tsx`, `src/planner/DetailPanel.tsx`, `src/home/Launcher.tsx`

## Purpose
The look of the apps, written with Tailwind 4 (see `spec/design/DESIGN.md`): a slim top bar, a menu that is a drawer on a
phone and a column on a computer, one-line task rows, details beside the list on a wide screen, light and dark following
the device. The screens keep plain class names; this file styles them with `@apply`. Checked by the test (it must compile
with Tailwind), the browser tests (layout and accessibility in light and dark) and Lighthouse.

## Interface
Tailwind CSS. Reply with the CSS in one code block. No other imports, no `tailwind.config`, no `@config`, no `@plugin`.

## Rules
- **import**: the first line is exactly `@import "tailwindcss";`. Then `@layer base { … }` for elements, then `@layer components { … }` for the apps' class names. Plain CSS (not `@apply`) is used only for `color-scheme` on `html`.
- **utilities-only**: every `@apply` uses only Tailwind 4 utilities and variants (`md:` is 48rem and wider, `lg:` 64rem and wider, `dark:` follows the device's dark mode, `hover:`, `focus-visible:`, `checked:`, `first:`, `motion-reduce:`, `placeholder:`). Colours come only from Tailwind's palette: no hex, `rgb()` or `hsl()` colours anywhere in the file.
- **base-page**: `html` gets plain CSS `color-scheme: light dark;` and `@apply bg-gray-50 font-sans text-gray-900 antialiased dark:bg-gray-950 dark:text-gray-100;`. `body` is `m-0 min-h-screen text-base leading-normal`.
- **base-text**: `h1` is `mt-0 mb-1 text-2xl font-semibold tracking-tight`; `h2` is `mt-6 mb-2 text-lg font-semibold`; `h3` is `mt-4 mb-2 font-semibold`; `p` is `my-2`; `a` is `text-blue-700 underline-offset-2 hover:underline dark:text-blue-400`; `main ul:not([class])` is `list-disc pl-6` and `main ol:not([class])` is `list-decimal pl-6`; `summary` is `cursor-pointer`.
- **inline-links**: in `@layer base`, after the `a` rule, a block with the selector exactly `p a` is `underline`, so a link inside a sentence stands out from the text around it (the accessibility scan's link-in-text-block rule).
- **base-focus**: `a, button, input, select, textarea, summary` get `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400`.
- **base-forms**: `label` is `mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400`. `input:not([type="checkbox"]):not([type="radio"]), select, textarea` are `block min-h-11 w-full rounded-lg border border-gray-400 bg-white px-3 py-2 text-base text-gray-900 placeholder:text-gray-600 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-400`. `input[type="checkbox"]` is `size-6 shrink-0 accent-blue-700`.
- **base-buttons**: `button` is `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border-0 bg-blue-700 px-4 font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-700`; `button:disabled` is `cursor-not-allowed opacity-60`.
- **base-tables**: `table` is `w-full border-collapse text-sm`; `th, td` are `border-b border-gray-200 px-2 py-2 text-left dark:border-gray-800`.
- **icon**: `.icon` is `size-5 shrink-0`.
- **topbar**: `.topbar` is `sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-gray-200 bg-white px-2 md:gap-4 md:px-4 dark:border-gray-800 dark:bg-gray-900`. `.topbar .brand` is `px-2 text-lg font-semibold text-gray-900 no-underline hover:no-underline dark:text-gray-100` (its own rule, before the Planner one; keep both). Inside Planner, `.planner .topbar .brand` is `hidden md:block md:w-56` (the name shows on a computer only). Straight after it, its own rule: `.planner .topbar:not(:has(.search)) .brand` is `block min-w-0 flex-1 truncate`, so in the Trip planner, whose bar has no search box, the name `Trip planner` shows on a phone too and fills the space.
- **menu-button**: `.menu-button` is `min-w-11 bg-transparent p-0 text-gray-700 hover:bg-gray-100 md:hidden dark:text-gray-300 dark:hover:bg-gray-800` (shown on a phone only).
- **search**: `.search` is `relative flex min-w-0 flex-1 items-center md:max-w-md`; `.search .icon` is `pointer-events-none absolute left-3 size-4 text-gray-600 dark:text-gray-400`; `.search input` is `min-h-10 rounded-full border-transparent bg-gray-100 pl-9 dark:border-transparent dark:bg-gray-800`.
- **save-state**: `.save-state` is `ml-auto hidden text-sm text-gray-600 md:block dark:text-gray-400` (computer only).
- **all-apps**: `.all-apps` is `inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800`.
- **body-grid**: `.planner-body` is `relative md:grid md:grid-cols-[var(--list-width,16rem)_minmax(0,1fr)]`; `.planner-body:has(> .detail)` is `lg:grid-cols-[var(--list-width,16rem)_minmax(0,1fr)_22rem]`, so the details panel becomes a third column beside the list on a wide screen.
- **list-resizer**: `.list-resizer` is `absolute top-0 bottom-0 z-10 hidden w-2 -translate-x-1 cursor-col-resize touch-none hover:bg-blue-200 focus-visible:bg-blue-300 md:block dark:hover:bg-blue-900` with `left: var(--list-width, 16rem)` written as plain CSS in the same rule, so the handle sits on the list panel's right edge on a computer and is hidden on a phone (#340 (Planner: a resizable list panel, so full list names show)).
- **drawer**: `.sidebar` is `invisible fixed top-14 bottom-0 left-0 z-40 w-72 max-w-[85vw] -translate-x-full overflow-y-auto border-r border-gray-200 bg-white p-2 shadow-xl transition-[translate,visibility] duration-200 motion-reduce:transition-none dark:border-gray-800 dark:bg-gray-900` and, from `md:`, `md:visible md:sticky md:top-14 md:z-auto md:h-[calc(100vh-3.5rem)] md:w-auto md:max-w-none md:translate-x-0 md:self-start md:shadow-none`. `.menu-open .sidebar` is `visible translate-x-0`.
- **backdrop**: `.backdrop` is `fixed inset-x-0 top-14 bottom-0 z-30 bg-black/40 md:hidden`. Stacking on a phone, lowest to highest: details panel `z-20`, top bar and backdrop `z-30`, menu drawer `z-40`, so the menu opens on top of an open task.
- **menu-items**: `.sidebar ul` is `m-0 list-none p-0`; `.sidebar a` is `flex min-h-11 items-center gap-3 rounded-lg px-3 text-gray-900 no-underline hover:bg-gray-100 hover:no-underline dark:text-gray-100 dark:hover:bg-gray-800`; `.sidebar a[aria-current="page"]` is `bg-blue-50 font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-200`; `.sidebar .name` is `min-w-0 flex-1 truncate`; `.sidebar .area` is `text-xs text-gray-600 dark:text-gray-400`; `.sidebar .count` is `ml-auto text-sm font-normal text-gray-600 dark:text-gray-400`; `.sidebar h2` is `mt-4 mb-1 px-3 text-sm font-semibold text-gray-600 dark:text-gray-400`; `.sidebar .more` is `mt-2 border-t border-gray-200 pt-2 dark:border-gray-800`.
- **new-list**: `.new-list` is `mt-2 flex flex-col gap-2 px-3`; `.new-list button` is `bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700`.
- **main**: `.planner-main` is `mx-auto w-full max-w-3xl p-4 md:p-6`; `.page` is `mx-auto max-w-3xl p-4 md:p-6`; `.subtitle` is `mt-0 mb-3 text-sm text-gray-600 dark:text-gray-400`; `.empty` is `text-gray-600 dark:text-gray-400`.
- **add-box**: `.add-task` is `mb-4 flex items-end gap-2`; `.add-task .field` is `flex flex-col`; `.add-task .grow` is `min-w-0 flex-1`; `.add-task label` is `text-xs`; `.add-task select` is `w-auto`.
- **task-list**: `.tasks` is `m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900`; `.tasks:empty` is `hidden`.
- **task-row**: (the round tick is `size-6`, see **tap-size**) `.task` is `grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 border-t border-gray-200 px-3 py-1 first:border-t-0 dark:border-gray-800`. `.task > input[type="checkbox"]` is `col-start-1 row-span-2 row-start-1 size-6 cursor-pointer appearance-none rounded-full border-2 border-gray-500 checked:border-blue-700 checked:bg-blue-700 dark:border-gray-400 dark:checked:border-blue-500 dark:checked:bg-blue-500`. `.task .title` is `col-start-2 row-start-1 min-h-9 justify-start bg-transparent px-0 py-1 text-left font-normal text-gray-900 hover:bg-transparent hover:underline dark:bg-transparent dark:text-gray-100 dark:hover:bg-transparent`. `.task .meta` is `col-start-2 row-start-2 flex flex-wrap items-center gap-x-1 pb-1 text-xs text-gray-600 dark:text-gray-400`. `.task .star` is `col-start-3 row-span-2 row-start-1 min-w-11 bg-transparent p-0 text-xl font-normal text-amber-700 hover:bg-gray-100 dark:bg-transparent dark:text-amber-400 dark:hover:bg-gray-800`.
- **reorder**: Planner's quiet reorder controls (#327 (Planner: reorder tasks by hand and keep the order)). `.reorder-toggle` is `ml-auto rounded-full border border-gray-300 bg-transparent px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 aria-pressed:border-blue-700 aria-pressed:bg-blue-700 aria-pressed:text-white dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800`. `.task .reorder` is `col-start-3 row-span-2 row-start-1 flex flex-col`. `.task .reorder .move` and `.task .reorder .move-gap` are `flex h-[22px] min-h-0 w-11 items-center justify-center rounded bg-transparent p-0 text-gray-400 hover:bg-gray-100 hover:text-gray-800 focus-visible:text-gray-800 dark:bg-transparent dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-100`. `.task.moved` is `bg-blue-50 dark:bg-blue-950` (no transition, so the tint shows at once). The general `button` rule's `min-h-11` must not apply to `.move`: hence `min-h-0`, so the pair is 44 pixels in all. `.task button:disabled` and `.task input:disabled` are `cursor-default opacity-60 hover:no-underline`.
- **task-states**: `.task.done .title` is `text-gray-600 line-through dark:text-gray-400`; `.task.selected` is `bg-blue-50 dark:bg-blue-950`; `.repeat` is `inline-flex items-center gap-1`; `.repeat .icon` is `size-3.5`; `.due.overdue` is `font-semibold text-red-700 dark:text-red-400`.
- **completed**: `.completed` is `mt-4`; `.completed > summary` is `flex min-h-11 items-center font-semibold text-gray-700 dark:text-gray-300`; `.completed .tasks` is `mt-2`.
- **detail**: `.detail` is `fixed top-14 right-0 bottom-0 z-20 w-full max-w-md overflow-y-auto border-l border-gray-200 bg-white p-4 shadow-xl md:p-6 dark:border-gray-800 dark:bg-gray-900` and, from `lg:`, `lg:sticky lg:top-14 lg:z-auto lg:h-[calc(100vh-3.5rem)] lg:max-w-none lg:self-start lg:shadow-none`. `.detail-buttons` is `flex flex-wrap gap-2`; `.detail-form` is `mt-4 flex flex-col gap-3`. `.detail-head` is `flex items-center justify-between gap-2` and `.detail-head h2` is `m-0`, so the heading lines up with the page's `h1`; `.detail-buttons p` is `m-0 w-full`.
- **fixes**: `.key-form` is `flex flex-col items-start gap-2`; `.page > footer` is `mt-6`; `main:focus` is `outline-none` (the page is focused only by code, after a notice is dismissed). The drawer's transition is `transition-[translate,visibility]`, so it slides out as well as in.
- **edition-banner**: `.edition-banner` is `m-0 bg-amber-100 px-3 py-1 text-center text-sm font-semibold text-amber-900 dark:bg-amber-900 dark:text-amber-100` (the test version's line at the top of every page).
- **app-version**: `.app-version` is `m-0 px-3 py-4 text-center text-xs text-gray-500 dark:text-gray-400` (the version line at the foot of every page).
- **messages**: `.message` is `mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300`; `.notice` is `fixed inset-x-4 bottom-4 z-50 m-0 flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-3 shadow-xl md:left-auto md:w-96 dark:border-gray-800 dark:bg-gray-900`; `.notice p` is `m-0 flex-1 text-sm` (a floating message at the bottom of the screen: it takes no room at the top, so the sticky top bar stays at the very top and the drawer and details panel, which start 3.5rem down, never slide under it).
- **button-variants**: `button.secondary` is `bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700`; `button.danger` is `border border-red-300 bg-transparent text-red-700 hover:bg-red-50 dark:border-red-800 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-950` (quieter than the main blue button, and red so deleting never looks like the safe choice).
- **lists-in-pages**: `.steps`, `.areas`, `.problems` and `.plan` lists are `list-none p-0`; `.list-tools` is `mb-4 rounded-lg border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900`; `.list-tools > summary` is `flex min-h-11 items-center text-sm font-semibold text-gray-700 dark:text-gray-300`; `.list-tools[open]` is `pb-3`; `.list-rename` is `flex items-end gap-2`; `.list-rename .field` is `flex flex-col`; `.list-rename .grow` is `min-w-0 flex-1`; `.list-delete` is `mt-3 flex flex-wrap items-center gap-2`; `.list-delete p` is `m-0 w-full text-sm text-red-700 dark:text-red-300`; `.ask-claude` is `flex flex-wrap gap-2`.
- **app-cards**: `.app-cards` is `m-0 grid list-none gap-4 p-0 md:grid-cols-2`; `.app-cards li` is `rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900`; `.app-cards h2` is `mt-0`.

- **tap-size**: every checkbox is at least 24 by 24 pixels: the base `input[type="checkbox"]` is `size-6 shrink-0 accent-blue-700`, and the task row's round tick is `size-6` too.
- **summary-arrow**: every `<summary>` shows an arrow: base `summary` is `cursor-pointer list-none before:mr-2 before:inline-block before:content-['▸']`, and `details[open] > summary` is `before:content-['▾']`.
- **check-rows**: steps and to-dos sit on one row each: `.steps ul` is `m-0 list-none p-0`; `.todo-items` is `m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900` (a panel, like the bookings); `.steps li` is `flex min-h-11 items-center gap-3`; `.todo-items li` is `flex min-h-11 items-center gap-3 border-t border-gray-200 px-3 first:border-t-0 dark:border-gray-800`; `.todo-items li button` (the to-do's Delete) is the same quiet button as `.steps li button`; their `label` is `m-0 min-w-0 flex-1 text-base font-normal text-gray-900 dark:text-gray-100`; `.steps li button` is `min-w-11 bg-transparent px-2 text-gray-600 hover:bg-gray-100 dark:bg-transparent dark:text-gray-400 dark:hover:bg-gray-800`; `.todo-items label.done` is `text-gray-600 line-through dark:text-gray-400`.
- **trip**: the Trip planner's classes, exactly as written out at the end of the Shape (on a phone `Add booking` is a full-width button on its own line, and a long booking title wraps rather than being cut short): `.trip-head`, `.trip-head h1`, `.trip-head button`, `.countdown`, `.dates`, `.still-to-book`, `.itinerary`, `.day`, `.day h2`, `.bookings`, `.bookings li`, `button.booking`, `button.booking[aria-current="true"]`, `.booking .time`, `.booking .title`, `.booking .ref`, `.to-book`, `.todos`, `.add-todo`, `.add-todo .grow`, `.trip-form`, `.email-paste`, `.email-paste > summary`, `.email-paste[open]`, `.check`, `.check label`, `.choices`, `.confirm`, `.confirm p`.
- **menu**: the Menu planner's classes, exactly as written out at the end of the Shape (lists of ingredients, meals, picks, the week, shopping and dates sit on the same white panel with a line between rows as the bookings; a day whose food is past its best-before date is tinted amber; the Earlier and Later buttons are at least 44 pixels tall): `.ingredient-form`, `.ingredient-form .field`, `.ingredients`, `.ingredients li`, `.ingredients .name`, `.facts`, `.add-meal`, `.add-meal .field`, `.add-meal .grow`, `.meal-list`, `.meal-list li`, `.meal-list a`, `.meal-list .count`, `.pick-list`, `.pick-list li`, `.pick-list label`, `.picked-count`, `.week-plan`, `.plan-day`, `.plan-day.late`, `.day-label`, `.meal-name`, `.use-by`, `.late-note`, `.moves`, `.moves button`, `.shop`, `.shopping-items`, `.shopping-items li`, `.shopping-items .name`, `.amount`, `.for`, `.speak`, `.speak .field`, `.speak textarea`, `.hint`, `.left-over`, `.unmatched`, `.unmatched ul`, `.unmatched li`, `.unmatched label`, `.date-items`, `.date-items li`, `.date-items label`, `.date-items input`.
- **exercise**: the Exercise planner's classes, exactly as written out at the end of the Shape (today's exercises, plans, a plan's days, exercises, types, templates, logged sets and progress sit on the same white panel with a line between rows as the bookings; the trend line takes the blue of links and its base line is grey; the doctor reminder is an amber note): `.today-items`, `.today-items li`, `.today-row`, `.today-name`, `.today-target`, `.today-done`, `.caution`, `.log-form`, `.log-form .field`, `.log-set`, `.log-set legend`, `.log-buttons`, `.add-plan`, `.add-plan .field`, `.add-plan .grow`, `.plan-list`, `.plan-list li`, `.plan-list a`, `.plan-list .count`, `.in-use`, `.item-form`, `.item-form .field`, `.plan-week`, `.plan-weekday`, `.plan-weekday h2`, `.plan-items`, `.plan-items li`, `.plan-items .name`, `.plan-items .target`, `.draft-plan`, `.draft-plan > summary`, `.draft-plan[open]`, `.draft-result`, `.draft-items`, `.draft-items li`, `.template-list`, `.template-list li`, `.template-list h2`, `.template-facts`, `.exercise-form`, `.exercise-form .field`, `.exercise-list`, `.exercise-list li`, `.exercise-list a`, `.exercise-list .count`, `.trend`, `.trend-axis`, `.trend-line`, `.trend-dot`, `.trend-summary`, `.log-list`, `.log-list li`, `.log-day`, `.log-sets`, `.progress-list`, `.progress-list li`, `.progress-list h2`, `.type-list`, `.type-list li`, `.type-list .name`, `.type-list .count`, `.type-form`, `.type-form .field`, `.type-measures`, `.type-measures legend`.

## Shape
```css
@import "tailwindcss";

@layer base {
  html {
    color-scheme: light dark;
    @apply bg-gray-50 font-sans text-gray-900 antialiased dark:bg-gray-950 dark:text-gray-100;
  }
  body {
    @apply m-0 min-h-screen text-base leading-normal;
  }
  /* … the other base rules, one selector per block … */
}

@layer components {
  .icon {
    @apply size-5 shrink-0;
  }
  .topbar {
    @apply sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-gray-200 bg-white px-2 md:gap-4 md:px-4 dark:border-gray-800 dark:bg-gray-900;
  }
  /* … the other component rules, in the order of the Rules … */
  /* The menu's own rules, written out in full: every one of them is needed, or the menu loses its look. */
  .sidebar ul {
    @apply m-0 list-none p-0;
  }
  .sidebar a {
    @apply flex min-h-11 items-center gap-3 rounded-lg px-3 text-gray-900 no-underline hover:bg-gray-100 hover:no-underline dark:text-gray-100 dark:hover:bg-gray-800;
  }
  .sidebar a[aria-current="page"] {
    @apply bg-blue-50 font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-200;
  }
  .sidebar .name {
    @apply min-w-0 flex-1 truncate;
  }
  .sidebar .area {
    @apply text-xs text-gray-600 dark:text-gray-400;
  }
  .sidebar .count {
    @apply ml-auto text-sm font-normal text-gray-600 dark:text-gray-400;
  }
  .sidebar h2 {
    @apply mt-4 mb-1 px-3 text-sm font-semibold text-gray-600 dark:text-gray-400;
  }
  .sidebar .more {
    @apply mt-2 border-t border-gray-200 pt-2 dark:border-gray-800;
  }
  button.secondary {
    @apply bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700;
  }
  button.danger {
    @apply border border-red-300 bg-transparent text-red-700 hover:bg-red-50 dark:border-red-800 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-950;
  }
  .list-tools {
    @apply mb-4 rounded-lg border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900;
  }
  .list-tools > summary {
    @apply flex min-h-11 items-center text-sm font-semibold text-gray-700 dark:text-gray-300;
  }
  .list-tools[open] {
    @apply pb-3;
  }
  .list-rename {
    @apply flex items-end gap-2;
  }
  .list-rename .field {
    @apply flex flex-col;
  }
  .list-rename .grow {
    @apply min-w-0 flex-1;
  }
  .list-delete {
    @apply mt-3 flex flex-wrap items-center gap-2;
  }
  .list-delete p {
    @apply m-0 w-full text-sm text-red-700 dark:text-red-300;
  }
  .new-list {
    @apply mt-2 flex flex-col gap-2 px-3;
  }
  .new-list button {
    @apply bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700;
  }
  /* The drawer and the details panel are each ONE selector with ONE @apply line holding the phone utilities and the md:/lg: ones together: */
  .sidebar {
    @apply invisible fixed top-14 bottom-0 left-0 z-40 w-72 max-w-[85vw] -translate-x-full overflow-y-auto border-r border-gray-200 bg-white p-2 shadow-xl transition-[translate,visibility] duration-200 motion-reduce:transition-none md:visible md:sticky md:top-14 md:z-auto md:h-[calc(100vh-3.5rem)] md:w-auto md:max-w-none md:translate-x-0 md:self-start md:shadow-none dark:border-gray-800 dark:bg-gray-900;
  }
  .menu-open .sidebar {
    @apply visible translate-x-0;
  }
  .planner-body {
    @apply md:grid md:grid-cols-[16rem_minmax(0,1fr)];
  }
  .planner-body:has(> .detail) {
    @apply lg:grid-cols-[16rem_minmax(0,1fr)_22rem];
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
  .key-form {
    @apply flex flex-col items-start gap-2;
  }
  .page > footer {
    @apply mt-6;
  }
  main:focus {
    @apply outline-none;
  }
  /* Bigger checkboxes, arrows on fold-out sections, and one-row steps and to-dos, written out in full: */
  /* (in @layer base:) input[type="checkbox"] { @apply size-6 shrink-0 accent-blue-700; }
     summary { @apply cursor-pointer list-none before:mr-2 before:inline-block before:content-['▸']; }
     details[open] > summary { @apply before:content-['▾']; } */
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
  .edition-banner {
    @apply m-0 bg-amber-100 px-3 py-1 text-center text-sm font-semibold text-amber-900 dark:bg-amber-900 dark:text-amber-100;
  }
  .app-version {
    @apply m-0 px-3 py-4 text-center text-xs text-gray-500 dark:text-gray-400;
  }
  /* The Trip planner, written out in full: */
  .trip-head {
    @apply flex flex-wrap items-center gap-3;
  }
  .trip-head h1 {
    @apply mb-0;
  }
  .trip-head button {
    @apply w-full justify-center md:ml-auto md:w-auto;
  }
  .countdown {
    @apply rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-200;
  }
  .dates {
    @apply mt-1 text-sm text-gray-600 dark:text-gray-400;
  }
  .still-to-book {
    @apply rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200;
  }
  .itinerary {
    @apply m-0 mt-4 list-none p-0;
  }
  .day {
    @apply mb-4;
  }
  .day h2 {
    @apply mt-0 mb-2 text-base;
  }
  .bookings {
    @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
  }
  .bookings li {
    @apply border-t border-gray-200 first:border-t-0 dark:border-gray-800;
  }
  button.booking {
    @apply flex w-full justify-start gap-3 rounded-none bg-transparent px-3 py-2 text-left font-normal text-gray-900 hover:bg-gray-50 dark:bg-transparent dark:text-gray-100 dark:hover:bg-gray-800;
  }
  button.booking[aria-current="true"] {
    @apply bg-blue-50 dark:bg-blue-950;
  }
  .booking .time {
    @apply w-16 shrink-0 text-sm text-gray-600 tabular-nums dark:text-gray-400;
  }
  .booking .title {
    @apply min-w-0 flex-1 break-words;
  }
  .booking .ref {
    @apply text-sm text-gray-600 dark:text-gray-400;
  }
  .to-book {
    @apply rounded-full bg-amber-100 px-2 text-xs font-semibold text-amber-900 dark:bg-amber-900 dark:text-amber-100;
  }
  .todos {
    @apply mt-6;
  }
  .add-todo {
    @apply flex items-end gap-2;
  }
  .add-todo .grow {
    @apply min-w-0 flex-1;
  }
  .trip-form {
    @apply flex flex-col gap-3 md:max-w-md;
  }
  .email-paste {
    @apply mb-4 rounded-lg border border-gray-200 px-3 dark:border-gray-800;
  }
  .email-paste > summary {
    @apply flex min-h-11 items-center text-sm font-semibold text-gray-700 dark:text-gray-300;
  }
  .email-paste[open] {
    @apply pb-3;
  }
  .check {
    @apply flex min-h-11 items-center gap-3;
  }
  .check label {
    @apply m-0 text-base font-normal text-gray-900 dark:text-gray-100;
  }
  .choices {
    @apply flex flex-wrap gap-2;
  }
  .confirm {
    @apply mt-2 flex flex-wrap items-center gap-2;
  }
  .app-cards {
    @apply m-0 grid list-none gap-4 p-0 md:grid-cols-2;
  }
  .app-cards li {
    @apply rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900;
  }
  .app-cards h2 {
    @apply mt-0;
  }
  .confirm p {
    @apply m-0 w-full;
  }
  .ingredient-form {
    @apply mt-2 flex flex-col gap-3 md:max-w-md;
  }
  .ingredient-form .field {
    @apply flex flex-col;
  }
  .ingredients {
    @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
  }
  .ingredients li {
    @apply flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gray-200 px-3 py-2 first:border-t-0 dark:border-gray-800;
  }
  .ingredients .name {
    @apply min-w-0 flex-1 font-semibold break-words;
  }
  .facts {
    @apply text-sm text-gray-600 dark:text-gray-400;
  }
  .add-meal {
    @apply mb-4 flex items-end gap-2;
  }
  .add-meal .field {
    @apply flex flex-col;
  }
  .add-meal .grow {
    @apply min-w-0 flex-1;
  }
  .meal-list {
    @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
  }
  .meal-list li {
    @apply border-t border-gray-200 first:border-t-0 dark:border-gray-800;
  }
  .meal-list a {
    @apply flex min-h-11 items-center gap-3 px-3 text-gray-900 no-underline hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800;
  }
  .meal-list .count {
    @apply ml-auto text-sm text-gray-600 dark:text-gray-400;
  }
  .pick-list {
    @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
  }
  .pick-list li {
    @apply flex min-h-11 items-center gap-3 border-t border-gray-200 px-3 first:border-t-0 dark:border-gray-800;
  }
  .pick-list label {
    @apply m-0 min-w-0 flex-1 text-base font-normal text-gray-900 dark:text-gray-100;
  }
  .picked-count {
    @apply mb-3 font-semibold;
  }
  .week-plan {
    @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
  }
  .plan-day {
    @apply grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-x-3 border-t border-gray-200 px-3 py-2 first:border-t-0 dark:border-gray-800;
  }
  .plan-day.late {
    @apply bg-amber-50 dark:bg-amber-950;
  }
  .day-label {
    @apply col-start-1 row-span-3 row-start-1 text-sm font-semibold text-gray-700 dark:text-gray-300;
  }
  .meal-name {
    @apply col-start-2 font-semibold break-words;
  }
  .use-by {
    @apply col-start-2 text-sm text-gray-600 dark:text-gray-400;
  }
  .late-note {
    @apply col-start-2 text-sm font-semibold text-amber-900 dark:text-amber-200;
  }
  .moves {
    @apply col-start-3 row-span-3 row-start-1 flex flex-col gap-1;
  }
  .moves button {
    @apply min-h-11 px-3 text-sm;
  }
  .shop {
    @apply mb-6;
  }
  .shopping-items {
    @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
  }
  .shopping-items li {
    @apply flex flex-wrap items-baseline gap-x-2 border-t border-gray-200 px-3 py-2 first:border-t-0 dark:border-gray-800;
  }
  .shopping-items .name {
    @apply font-semibold break-words;
  }
  .amount {
    @apply text-gray-700 dark:text-gray-300;
  }
  .for {
    @apply w-full text-sm text-gray-600 dark:text-gray-400;
  }
  .speak {
    @apply mb-4 flex flex-col items-start gap-3;
  }
  .speak .field {
    @apply flex w-full flex-col;
  }
  .speak textarea {
    @apply w-full;
  }
  .hint {
    @apply m-0 text-sm text-gray-600 dark:text-gray-400;
  }
  .left-over {
    @apply m-0 text-sm text-amber-900 dark:text-amber-200;
  }
  .unmatched {
    @apply mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950;
  }
  .unmatched ul {
    @apply m-0 flex list-none flex-col gap-3 p-0;
  }
  .unmatched li {
    @apply flex flex-wrap items-end gap-2;
  }
  .unmatched label {
    @apply w-full;
  }
  .date-items {
    @apply m-0 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
  }
  .date-items li {
    @apply flex min-h-11 flex-wrap items-center gap-x-3 border-t border-gray-200 px-3 py-1 first:border-t-0 dark:border-gray-800;
  }
  .date-items label {
    @apply m-0 min-w-0 flex-1 text-base font-normal text-gray-900 dark:text-gray-100;
  }
  .date-items input {
    @apply w-auto;
  }
  /* The Exercise planner's own rules, written out in full. */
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
}
```
Copy each rule's utilities exactly, in one `@apply` line per selector (a selector with both phone and `md:`/`lg:` utilities
puts them all on that one line). Never write a variant into a selector: `.sidebar.md\:visible` or `.detail.md\:sticky` match nothing,
so the menu would stay hidden on a computer. Selectors are only the class names the Rules give.

## Out of scope
Animations beyond the menu slide, web fonts, a manual dark-mode switch.
