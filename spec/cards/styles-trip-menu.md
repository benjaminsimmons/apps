# styles-trip-menu.css

**File:** `src/styles-trip-menu.css`
**Tests:** `tests/styles-trip-menu.test.ts`
**Depends on:** none

## Purpose
The look of the Trip planner and the Menu planner. Part of the apps' stylesheet: `src/styles.css` pulls this file in with `@import`, so it is compiled with Tailwind 4 like the rest. Split out so each part of the stylesheet is short enough to write in one go.

## Interface
Tailwind CSS. Reply with the CSS in one code block. The file is exactly one `@layer components { … }` block: no `@import`, no `@layer base`, no `tailwind.config`, no `@config`, no `@plugin`.

## Rules
- **layer**: the first line is exactly `@layer components {` and the last line is exactly `}`.
- **trip**: the Trip planner's classes, exactly as written out in the Shape (on a phone `Add booking` is a full-width button on its own line, and a long booking title wraps rather than being cut short): `.trip-head`, `.trip-head h1`, `.trip-head button`, `.countdown`, `.dates`, `.still-to-book`, `.itinerary`, `.day`, `.day h2`, `.bookings`, `.bookings li`, `button.booking`, `button.booking[aria-current="true"]`, `.booking .time`, `.booking .title`, `.booking .ref`, `.to-book`, `.todos`, `.add-todo`, `.add-todo .grow`, `.trip-form`, `.email-paste`, `.email-paste > summary`, `.email-paste[open]`, `.check`, `.check label`, `.choices`, `.confirm`, `.confirm p`.
- **menu**: the Menu planner's classes, exactly as written out in the Shape (lists of ingredients, meals, picks, the week, shopping and dates sit on the same white panel with a line between rows as the bookings; a day whose food is past its best-before date is tinted amber; on a phone an ingredient's name takes the whole row, with its details and buttons wrapping below it, and its words are never broken in the middle; the Earlier and Later buttons are at least 44 pixels tall): `.ingredient-form`, `.ingredient-form .field`, `.ingredients`, `.ingredients li`, `.ingredients .name`, `.facts`, `.add-meal`, `.add-meal .field`, `.add-meal .grow`, `.meal-list`, `.meal-list li`, `.meal-list a`, `.meal-list .count`, `.pick-list`, `.pick-list li`, `.pick-list label`, `.picked-count`, `.week-plan`, `.plan-day`, `.plan-day.late`, `.day-label`, `.meal-name`, `.use-by`, `.late-note`, `.moves`, `.moves button`, `.shop`, `.shopping-items`, `.shopping-items li`, `.shopping-items .name`, `.amount`, `.for`, `.speak`, `.speak .field`, `.speak textarea`, `.hint`, `.left-over`, `.unmatched`, `.unmatched ul`, `.unmatched li`, `.unmatched label`, `.date-items`, `.date-items li`, `.date-items label`, `.date-items input`.
- **menu-panel**: the Menu planner's hidden left menu ("Menu planner: collapse and show the left panel"), exactly as written out in the Shape: `.nav-hide` and `.nav-show` are not shown on a phone (`hidden`) and shown from `md`; from `md`, `.nav-hidden #menu-nav` is hidden, `.nav-hidden > div` (the page's body) has one column, and `.nav-hidden #main` has no largest width, so the page takes the whole window. The selectors name `#menu-nav` and `#main`, not `.sidebar` and `.planner-main`, so they never match the main stylesheet's `.sidebar {` and `.planner-main {` checks.
- **menu-favourites**: `.meal-list li` is a flex row so the star `.meal-list .fav` (at least 44 pixels wide, amber) sits beside the link, which takes the rest; `.fav-mark` is a small amber badge ("Menu planner: favourite meals"). Exactly as written out in the Shape.
- **utilities-only**: every `@apply` uses only Tailwind 4 utilities, and there are no colour codes (`#…`, `rgb(`, `hsl(`).
- **menu-fill-week**: `.week-mix` is small grey text close under the count; `.fill-week` is a row that wraps (`flex flex-wrap items-center`), holding the button and its hint ("Menu planner: pick a varied week from the meal list").
- **menu-shops**: `.shop-list` is a rounded bordered list like `.ingredients`; `.shop-list li` is a row that wraps, at least 44 pixels tall (`min-h-11`); `.shop-list .name` takes the spare width; `.shop-rename` and `.shop-add` are rows that wrap ("Menu planner: shop drop-down that suggests as you type, with an editable shop list").
- **menu-receipt**: `.receipt-read textarea` takes the full width; `.receipt-rows` is a rounded bordered list like `.ingredients`, and `.receipt-rows li` a row that wraps, its fields lined up at the bottom ("Menu planner: scan a supermarket receipt to load ingredients").

## Shape
The whole file, exactly:
```css
@layer components {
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
    @apply basis-full font-semibold break-normal md:min-w-0 md:flex-1 md:basis-auto;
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
    @apply flex items-center border-t border-gray-200 first:border-t-0 dark:border-gray-800;
  }
  .meal-list a {
    @apply flex min-h-11 min-w-0 flex-1 items-center gap-3 px-3 text-gray-900 no-underline hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800;
  }
  .meal-list .fav {
    @apply min-w-11 bg-transparent px-2 text-xl text-amber-700 hover:bg-gray-100 dark:text-amber-400 dark:hover:bg-gray-800;
  }
  .fav-mark {
    @apply ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200;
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
  /* The Menu planner's left menu, hidden on a computer with "Hide menu": */
  .nav-hide {
    @apply mb-2 hidden w-full md:flex;
  }
  .nav-show {
    @apply mb-4 hidden md:inline-flex;
  }
  .nav-hidden #menu-nav {
    @apply md:hidden;
  }
  .nav-hidden > div {
    @apply md:grid-cols-[minmax(0,1fr)];
  }
  .nav-hidden #main {
    @apply md:max-w-none;
  }
}
```
Copy each rule's utilities exactly, in one `@apply` line per selector. Never write a variant into a selector: selectors are only the class names the Rules give.

## Out of scope
Every other app's rules (they are in `src/styles.css` and the other part).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  }
  .week-mix {
=======
  }
  .receipt-read textarea {
    @apply w-full;
  }
  .receipt-rows {
    @apply m-0 mb-4 list-none overflow-hidden rounded-xl border border-gray-200 bg-white p-0 dark:border-gray-800 dark:bg-gray-900;
  }
  .receipt-rows li {
    @apply flex flex-wrap items-end gap-x-3 gap-y-2 border-t border-gray-200 px-3 py-2 first:border-t-0 dark:border-gray-800;
  }
  .week-mix {
>>>>>>> REPLACE
```
