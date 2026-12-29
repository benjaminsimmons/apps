# styles.css

**File:** `src/styles.css`
**Tests:** `tests/styles.test.ts`, `tests/styles-search-advanced.test.ts`
**Depends on:** `src/styles-trip-menu.css`, `src/styles-exercise.css`, `src/styles-planner.css`, `src/planner/PlannerApp.tsx`, `src/planner/TopBar.tsx`, `src/planner/Sidebar.tsx`, `src/planner/AddTask.tsx`, `src/planner/TaskRow.tsx`, `src/planner/TaskView.tsx`, `src/planner/DetailPanel.tsx`, `src/home/Launcher.tsx`

## Purpose
The look of the apps, written with Tailwind 4 (see `spec/design/DESIGN.md`): a slim top bar, a menu that is a drawer on a
phone and a column on a computer, one-line task rows, details beside the list on a wide screen, light and dark following
the device. The screens keep plain class names; this file styles them with `@apply`. Checked by the test (it must compile
with Tailwind), the browser tests (layout and accessibility in light and dark) and Lighthouse.

## Interface
Tailwind CSS. Reply with the CSS in one code block. No other imports than the three in the Shape, no `tailwind.config`, no `@config`, no `@plugin`.

## Rules
- **import**: the first line is exactly `@import "tailwindcss";`. Then `@layer base { … }` for elements, then `@layer components { … }` for the apps' class names. Plain CSS (not `@apply`) is used only for `color-scheme` on `html`.
- **split**: the Trip and Menu planners' rules are in `src/styles-trip-menu.css` and the Exercise planner's in `src/styles-exercise.css`, and the Planner's task screen (the add box, task rows, reordering, task states, Completed, the details panel, steps and to-dos) in `src/styles-planner.css`, each with its own card; this file pulls them in with `@import "./styles-trip-menu.css";`, `@import "./styles-exercise.css";` and `@import "./styles-planner.css";` on the three lines straight after the first, and has none of their rules itself.
- **utilities-only**: every `@apply` uses only Tailwind 4 utilities and variants (`md:` is 48rem and wider, `lg:` 64rem and wider, `dark:` follows the device's dark mode, `hover:`, `focus-visible:`, `checked:`, `first:`, `motion-reduce:`, `placeholder:`). Colours come only from Tailwind's palette: no hex, `rgb()` or `hsl()` colours anywhere in the file.
- **base-page**: `html` gets plain CSS `color-scheme: light dark;` and `@apply bg-gray-50 font-sans text-gray-900 antialiased dark:bg-gray-950 dark:text-gray-100;`. `body` is `m-0 min-h-screen text-base leading-normal`.
- **base-text**: `h1` is `mt-0 mb-1 text-2xl font-semibold tracking-tight`; `h2` is `mt-6 mb-2 text-lg font-semibold`; `h3` is `mt-4 mb-2 font-semibold`; `p` is `my-2`; `a` is `text-blue-700 underline-offset-2 hover:underline dark:text-blue-400`; `main ul:not([class])` is `list-disc pl-6` and `main ol:not([class])` is `list-decimal pl-6`; `summary` is `cursor-pointer`.
- **message-lines**: in `@layer base`, straight after the `p` rule, a block with the selector exactly `[role="alert"], .message` is `whitespace-pre-line`, so a message with a line break in it (such as Google's own reason under a Gemini error) shows that line on a line of its own.
- **ai-log**: in `@layer components`, straight before `.app-version`, `.ai-log pre, .card-suggest pre` is `max-h-80 overflow-auto rounded-lg bg-gray-100 p-3 text-sm whitespace-pre-wrap break-words dark:bg-gray-900`, so long requests and answers on the AI usage page, and a drafted spec card, wrap and scroll inside their box.
- **inline-links**: in `@layer base`, after the `a` rule, a block with the selector exactly `p a` is `underline`, so a link inside a sentence stands out from the text around it (the accessibility scan's link-in-text-block rule).
- **base-focus**: `a, button, input, select, textarea, summary` get `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400`.
- **base-forms**: `label` is `mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400`. `input:not([type="checkbox"]):not([type="radio"]), select, textarea` are `block min-h-11 w-full rounded-lg border border-gray-400 bg-white px-3 py-2 text-base text-gray-900 placeholder:text-gray-600 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-400`. `input[type="checkbox"]` is `size-6 shrink-0 accent-blue-700`.
- **tick-box-rows**: every tick box and choice button has its text to its right, on the same line, never below it ("On layout the checkbox have text to right not below"). In `@layer base`, after the `input[type="checkbox"]` rule, four blocks, one selector each, in this order: `label:has(> input[type="checkbox"])` is `flex items-center gap-2`; `label:has(> input[type="radio"])` is `flex items-center gap-2`; `div:has(> input[type="checkbox"] + label)` is `flex items-center gap-2`; `input[type="checkbox"] + label` is `mb-0`.
- **base-buttons**: `button` is `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border-0 bg-blue-700 px-4 font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-700`; `button:disabled` is `cursor-not-allowed opacity-60`.
- **base-tables**: `table` is `w-full border-collapse text-sm`; `th, td` are `border-b border-gray-200 px-2 py-2 text-left dark:border-gray-800`.
- **icon**: `.icon` is `size-5 shrink-0`.
- **topbar**: `.topbar` is `sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-gray-200 bg-white px-2 md:gap-4 md:px-4 dark:border-gray-800 dark:bg-gray-900`. `.topbar .brand` is `px-2 text-lg font-semibold text-gray-900 no-underline hover:no-underline dark:text-gray-100` (its own rule, before the Planner one; keep both). Inside Planner, `.planner .topbar .brand` is `hidden md:block md:w-56` (the name shows on a computer only). Straight after it, its own rule: `.planner .topbar:not(:has(.search)) .brand` is `block min-w-0 flex-1 truncate`, so in the Trip planner, whose bar has no search box, the name `Trip planner` shows on a phone too and fills the space.
- **menu-button**: `.menu-button` is `min-w-11 bg-transparent p-0 text-gray-700 hover:bg-gray-100 md:hidden dark:text-gray-300 dark:hover:bg-gray-800` (shown on a phone only).
- **search**: `.search` is `relative flex min-w-0 flex-1 items-center md:max-w-md`; `.search .icon` is `pointer-events-none absolute left-3 size-4 text-gray-600 dark:text-gray-400`; `.search input` is `min-h-10 rounded-full border-transparent bg-gray-100 pl-9 dark:border-transparent dark:bg-gray-800`.
- **search-advanced** ("Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"): straight after the `.search input` rule, `.search .advanced-open` is `ml-2 min-h-10 shrink-0 rounded-full px-3 text-sm`, so the Advanced button sits beside the search box at its height, round like it, and never squeezes smaller than its word; the box takes the space left. Its colours come from `button.secondary`.
- **save-state**: `.save-state` is `ml-auto hidden text-sm text-gray-600 md:block dark:text-gray-400` (computer only).
- **all-apps**: `.all-apps` is `inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800`.
- **body-grid**: `.planner-body` is `relative md:grid md:grid-cols-[var(--list-width,16rem)_minmax(0,1fr)]` (the third column for the details panel is in `src/styles-planner.css`).
- **list-resizer**: `.list-resizer` is `absolute top-0 bottom-0 left-[var(--list-width,16rem)] z-10 hidden w-2 -translate-x-1 cursor-col-resize touch-none hover:bg-blue-200 focus-visible:bg-blue-300 md:block dark:hover:bg-blue-900`, one `@apply` line in one rule, so the handle sits on the list panel's right edge on a computer and is hidden on a phone (#340 (Planner: a resizable list panel, so full list names show)).
- **drawer**: `.sidebar` is `invisible fixed top-14 bottom-0 left-0 z-40 w-72 max-w-[85vw] -translate-x-full overflow-y-auto border-r border-gray-200 bg-white p-2 shadow-xl transition-[translate,visibility] duration-200 motion-reduce:transition-none dark:border-gray-800 dark:bg-gray-900` and, from `md:`, `md:visible md:sticky md:top-14 md:z-auto md:h-[calc(100vh-3.5rem)] md:w-auto md:max-w-none md:translate-x-0 md:self-start md:shadow-none`. `.menu-open .sidebar` is `visible translate-x-0`.
- **backdrop**: `.backdrop` is `fixed inset-x-0 top-14 bottom-0 z-30 bg-black/40 md:hidden`. Stacking on a phone, lowest to highest: details panel `z-20`, top bar and backdrop `z-30`, menu drawer `z-40`, so the menu opens on top of an open task.
- **menu-items**: `.sidebar ul` is `m-0 list-none p-0`; `.sidebar a` is `flex min-h-11 items-center gap-3 rounded-lg px-3 text-gray-900 no-underline hover:bg-gray-100 hover:no-underline dark:text-gray-100 dark:hover:bg-gray-800`; `.sidebar a[aria-current="page"]` is `bg-blue-50 font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-200`; `.sidebar .name` is `min-w-0 flex-1 truncate`; `.sidebar .area` is `text-xs text-gray-600 dark:text-gray-400`; `.sidebar .count` is `ml-auto text-sm font-normal text-gray-600 dark:text-gray-400`; `.sidebar h2` is `mt-4 mb-1 px-3 text-sm font-semibold text-gray-600 dark:text-gray-400`; `.sidebar .more` is `mt-2 border-t border-gray-200 pt-2 dark:border-gray-800`.
- **new-list**: `.new-list` is `mt-2 flex flex-col gap-2 px-3`; `.new-list button` is `bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700`.
- **main**: `.planner-main` is `mx-auto w-full max-w-3xl p-4 md:p-6`; `.page` is `mx-auto max-w-3xl p-4 md:p-6`; `.subtitle` is `mt-0 mb-3 text-sm text-gray-600 dark:text-gray-400`; `.empty` is `text-gray-600 dark:text-gray-400`.
- **fixes**: `.key-form` is `flex flex-col items-start gap-2`; `.page > footer` is `mt-6`; `main:focus` is `outline-none` (the page is focused only by code, after a notice is dismissed). The drawer's transition is `transition-[translate,visibility]`, so it slides out as well as in.
- **edition-banner**: `.edition-banner` is `m-0 bg-amber-100 px-3 py-1 text-center text-sm font-semibold text-amber-900 dark:bg-amber-900 dark:text-amber-100` (the test version's line at the top of every page).
- **app-version**: `.app-version` is `m-0 px-3 py-4 text-center text-xs text-gray-500 dark:text-gray-400` (the version line at the foot of every page).
- **messages**: `.message` is `mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300`; `.notice` is `fixed inset-x-4 bottom-4 z-50 m-0 flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-3 shadow-xl md:left-auto md:w-96 dark:border-gray-800 dark:bg-gray-900`; `.notice p` is `m-0 flex-1 text-sm` (a floating message at the bottom of the screen: it takes no room at the top, so the sticky top bar stays at the very top and the drawer and details panel, which start 3.5rem down, never slide under it).
- **button-variants**: `button.secondary` is `bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700`; `button.danger` is `border border-red-300 bg-transparent text-red-700 hover:bg-red-50 dark:border-red-800 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-950` (quieter than the main blue button, and red so deleting never looks like the safe choice).
- **lists-in-pages**: `.steps`, `.areas`, `.problems` and `.plan` lists are `list-none p-0`; `.list-tools` is `mb-4 rounded-lg border border-gray-200 bg-white px-3 dark:border-gray-800 dark:bg-gray-900`; `.list-tools > summary` is `flex min-h-11 items-center text-sm font-semibold text-gray-700 dark:text-gray-300`; `.list-tools[open]` is `pb-3`; `.list-rename` is `flex items-end gap-2`; `.list-rename .field` is `flex flex-col`; `.list-rename .grow` is `min-w-0 flex-1`; `.list-delete` is `mt-3 flex flex-wrap items-center gap-2`; `.list-delete p` is `m-0 w-full text-sm text-red-700 dark:text-red-300`; `.ask-claude` is `flex flex-wrap gap-2`.
- **app-cards**: `.app-cards` is `m-0 grid list-none gap-4 p-0 md:grid-cols-2`; `.app-cards li` is `rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900`; `.app-cards h2` is `mt-0`.

- **tap-size**: every checkbox is at least 24 by 24 pixels: the base `input[type="checkbox"]` is `size-6 shrink-0 accent-blue-700`, and the task row's round tick is `size-6` too.
- **summary-arrow**: every `<summary>` shows an arrow: base `summary` is `cursor-pointer list-none before:mr-2 before:inline-block before:content-['▸']`, and `details[open] > summary` is `before:content-['▾']`.

## Shape
```css
@import "tailwindcss";
@import "./styles-trip-menu.css";
@import "./styles-exercise.css";
@import "./styles-planner.css";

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
  .planner-main {
    @apply mx-auto w-full max-w-3xl p-4 md:p-6;
  }
  .icon {
    @apply size-5 shrink-0;
  }
  .topbar {
    @apply sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-gray-200 bg-white px-2 md:gap-4 md:px-4 dark:border-gray-800 dark:bg-gray-900;
  }
  /* … the other component rules, in the order of the Rules … */
  .search input {
    @apply min-h-10 rounded-full border-transparent bg-gray-100 pl-9 dark:border-transparent dark:bg-gray-800;
  }
  .search .advanced-open {
    @apply ml-2 min-h-10 shrink-0 rounded-full px-3 text-sm;
  }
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
    @apply relative md:grid md:grid-cols-[var(--list-width,16rem)_minmax(0,1fr)];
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
  .edition-banner {
    @apply m-0 bg-amber-100 px-3 py-1 text-center text-sm font-semibold text-amber-900 dark:bg-amber-900 dark:text-amber-100;
  }
  .app-version {
    @apply m-0 px-3 py-4 text-center text-xs text-gray-500 dark:text-gray-400;
  }
}
```
Copy each rule's utilities exactly, in one `@apply` line per selector (a selector with both phone and `md:`/`lg:` utilities
puts them all on that one line). Never write a variant into a selector: `.sidebar.md\:visible` or `.detail.md\:sticky` match nothing,
so the menu would stay hidden on a computer. Selectors are only the class names the Rules give.

## Out of scope
Animations beyond the menu slide, web fonts, a manual dark-mode switch.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
    @apply min-h-10 rounded-full border-transparent bg-gray-100 pl-9 dark:border-transparent dark:bg-gray-800;
  }
=======
    @apply min-h-10 rounded-full border-transparent bg-gray-100 pl-9 dark:border-transparent dark:bg-gray-800;
  }
  .search .advanced-open {
    @apply ml-2 min-h-10 shrink-0 rounded-full px-3 text-sm;
  }
>>>>>>> REPLACE
```
