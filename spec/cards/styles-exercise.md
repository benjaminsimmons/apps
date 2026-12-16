# styles-exercise.css

**File:** `src/styles-exercise.css`
**Tests:** `tests/styles-exercise.test.ts`
**Depends on:** none

## Purpose
The look of the Exercise planner. Part of the apps' stylesheet: `src/styles.css` pulls this file in with `@import`, so it is compiled with Tailwind 4 like the rest. Split out so each part of the stylesheet is short enough to write in one go.

## Interface
Tailwind CSS. Reply with the CSS in one code block. The file is exactly one `@layer components { … }` block: no `@import`, no `@layer base`, no `tailwind.config`, no `@config`, no `@plugin`.

## Rules
- **layer**: the first line is exactly `@layer components {` and the last line is exactly `}`.
- **exercise**: the Exercise planner's classes, exactly as written out in the Shape (today's exercises, plans, a plan's days, exercises, types, templates, logged sets and progress sit on the same white panel with a line between rows as the bookings; the trend line takes the blue of links and its base line is grey; the doctor reminder is an amber note): `.today-items`, `.today-items li`, `.today-row`, `.today-name`, `.today-target`, `.today-done`, `.caution`, `.log-form`, `.log-form .field`, `.log-set`, `.log-set legend`, `.log-buttons`, `.add-plan`, `.add-plan .field`, `.add-plan .grow`, `.plan-list`, `.plan-list li`, `.plan-list a`, `.plan-list .count`, `.in-use`, `.item-form`, `.item-form .field`, `.plan-week`, `.plan-weekday`, `.plan-weekday h2`, `.plan-items`, `.plan-items li`, `.plan-items .name`, `.plan-items .target`, `.draft-plan`, `.draft-plan > summary`, `.draft-plan[open]`, `.draft-result`, `.draft-items`, `.draft-items li`, `.template-list`, `.template-list li`, `.template-list h2`, `.template-facts`, `.exercise-form`, `.exercise-form .field`, `.exercise-list`, `.exercise-list li`, `.exercise-list a`, `.exercise-list .count`, `.trend`, `.trend-axis`, `.trend-line`, `.trend-dot`, `.trend-summary`, `.log-list`, `.log-list li`, `.log-day`, `.log-sets`, `.progress-list`, `.progress-list li`, `.progress-list h2`, `.type-list`, `.type-list li`, `.type-list .name`, `.type-list .count`, `.type-form`, `.type-form .field`, `.type-measures`, `.type-measures legend`.
- **utilities-only**: every `@apply` uses only Tailwind 4 utilities, and there are no colour codes (`#…`, `rgb(`, `hsl(`).

## Shape
The whole file, exactly:
```css
@layer components {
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
Copy each rule's utilities exactly, in one `@apply` line per selector. Never write a variant into a selector: selectors are only the class names the Rules give.

## Out of scope
Every other app's rules (they are in `src/styles.css` and the other part).
