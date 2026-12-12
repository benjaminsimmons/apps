# Design rules for the apps (Tailwind restyle)

The look every screen follows. `spec/design/mockup.html` shows it; where the two differ, this file wins.
Backlog: #255 (Restyle the apps with Tailwind: top bar, side menu, dark mode, less scrolling).

## How Tailwind is used

- Tailwind 4, through the `@tailwindcss/vite` plugin. There is no `tailwind.config.js`.
- `src/styles.css` starts with `@import "tailwindcss";` and styles the apps' own class names
  (`.topbar`, `.sidebar`, `.task` …) with `@apply`, inside `@layer base` and `@layer components`.
- Components keep their plain class names; they do not carry long utility lists. The one utility
  class used in components is `sr-only`, for text that only screen readers read.
- Dark mode follows the device: Tailwind's `dark:` variant (`prefers-color-scheme: dark`).
  `index.html` declares `<meta name="color-scheme" content="light dark">`.

## Colours (Tailwind's own palette)

| Role | Light | Dark |
|---|---|---|
| Page background | `gray-50` | `gray-950` |
| Surfaces (bar, menu, rows, panels) | `white` | `gray-900` |
| Text | `gray-900` | `gray-100` |
| Muted text (subtitles, task facts, counts) | `gray-600` | `gray-400` |
| Lines and borders | `gray-200` | `gray-800` |
| Accent: main buttons (white text) | `blue-700` | `blue-600` |
| Accent: links, focus ring | `blue-700` | `blue-400` |
| Current page in the menu | `blue-50` background, `blue-800` text | `blue-950` background, `blue-200` text |
| Star (important) | `amber-700` | `amber-400` |
| Danger (errors, overdue) | `red-700` | `red-400` |

Every text colour keeps a contrast of at least 4.5 to 1 on its background, in both modes.
No gradients, no heavy shadows: surfaces are separated by 1px lines; the menu drawer and the details
panel on a phone may use `shadow-xl`.

## Type and spacing

- System font stack, 16px body, line height 1.5. Headings: page `h1` `text-2xl font-semibold`,
  `h2` `text-lg font-semibold`.
- Controls are at least 44px tall (`min-h-11`) for touch; rounded `rounded-lg`.
- Focus: every link, button, input, select, textarea and summary shows a 2px accent ring
  (`outline-2 outline-offset-2`) on `:focus-visible`.

## Layout: Planner

```
phone (< 48rem)                       computer (>= 48rem)                   wide (>= 64rem)
+---------------------------+         +-----------------------------------+  + details beside the list:
| [menu] [ search ... ] [apps]|       | Planner [ search ]    Saved [apps]|  +--------+---------+--------+
+---------------------------+         +--------+--------------------------+  | menu   | list    | details|
| My Day                    |         | menu   | My Day                   |  +--------+---------+--------+
| [Add a task ...][Repeat][+]|        | (open) | [Add a task][Repeat][Add]|
| ( ) task one          *   |         |        | ( ) task one          *  |
| ( ) task two          *   |         |        | ( ) task two          *  |
```

- **Top bar** (`header.topbar`): sticky at the top (`sticky top-0 z-30`), 3.5rem tall, surface colour,
  a line below. Left to right: the menu button (phone only), the app name `Planner` as a link to My Day
  (computer only, as wide as the menu), the search box (fills the space; at most 28rem on a computer),
  the save status (`Saved`, `Saving…`, `Not saved`; computer only), and an `All apps` icon link.
- **Menu** (`nav.sidebar#planner-menu`): on a computer, a column 16rem wide on the left, sticky under
  the bar, as tall as the window, scrolling on its own. On a phone it is a drawer: fixed on the left,
  under the bar, 18rem wide (at most 85% of the screen), hidden (`invisible -translate-x-full`) until
  the menu button opens it, then shown with a short slide (`transition-transform`). A dimmed backdrop
  button covers the rest of the screen while it is open. It closes when a page is picked, when the
  backdrop is tapped, or on Escape.
- **Menu items**: each link is a row with an icon (1.25rem), the name, and the count pushed to the right
  as a small muted number. The current page uses the "current page" colours. Groups are separated by a
  small muted heading (`Lists`) or a line.
- **Main area**: padding 1rem on a phone, 1.5rem on a computer, content at most 48rem wide.
  The page `h1` comes first, then any tools (List options), the subtitle, the add box, then the tasks.
- **Add box**: one row: the task box (fills the space), the Repeat choice, the `Add` button. Their
  labels sit above them, small and muted.
- **Task rows**: one row per task, on the surface colour with a line between rows (a list, not cards).
  A round tick on the left, the title filling the middle, the star on the right. The facts (list, due
  date, steps, `Repeats` with its icon, `Reminder`) sit on a second, smaller muted line under the title,
  only when there are any. A selected task has the current-page background.
- **Completed**: a `details` element, folded until opened, with `Completed (n)` as its summary.
- **Details panel** (`aside.detail`): at 64rem and wider, a third column 22rem wide, beside the list,
  sticky under the bar, scrolling on its own. Narrower than that, it is fixed on the right under the bar,
  full height, at most 28rem wide, over the list, with `shadow-xl`; its `Close` button closes it.
- **Other pages** (Settings, Import and export, Guide, …) use the same main area; forms stack their
  fields with labels above, and sections are separated by space, not boxes.

## Layout: Trip planner

The same frame as the Planner: top bar, menu (drawer on a phone), main column, and a panel beside it
from 64rem.

- **Top bar**: the menu button (phone only), the name `Trip planner` as a link to the trip list
  (on a phone too, filling the space, since there is no search box), the save status, and `All apps`.
- **Menu** (`nav.sidebar#trip-menu`): under a `Trips` heading the trips, then New trip,
  Import and export, Settings, Guide, How it works and All apps.
- **Trip page**: the trip name as the heading with the countdown badge (`12 days to go`, `Under way`,
  `Finished`) and the dates beneath; `Add booking` sits right of the heading on a computer and is a
  full-width button on its own line on a phone. Then the amber `Still to book` banner, if any.
- **Itinerary**: one block per day, a small heading, then the bookings on a white panel
  (dark: gray-900) with a line between rows. Each row: time, title (wraps, never cut short),
  reference, and a `To book` badge when it is not booked.
- **Booking form** (`aside.detail`): beside the itinerary from 64rem, over it on a phone. `Close` is
  the first button, straight under the heading, so it is on the first screen.
- **To-do list**: under the itinerary, on the same white panel with lines between rows; each row a
  checkbox, its text (struck through and muted when ticked) and a quiet `Delete` text button.

## Layout: Menu planner

The same frame as the Trip planner: top bar, menu (drawer on a phone), and one main column. There is no
side panel: every page is one column, so it reads the same on a phone in the kitchen as on a computer.

- **Top bar**: the menu button (phone only), the name `Menu planner` as a link to this week, the save
  status, and `All apps`.
- **Menu** (`nav.sidebar#menu-nav`): This week, Pick meals (with `4/7`), Shopping list, Best-before
  dates and Meals (with the number of meals), then Import and export, Settings, Guide, How it works and
  All apps.
- **This week**: the days on one white panel with a line between rows. Each row: the day (`Mon 4 Jan`),
  the meal's name as a link, its earliest best-before date, and quiet `Earlier` and `Later` buttons on
  the right, at least 44 pixels tall. A day whose food would be past its date is tinted amber with
  `Past its best-before by then`. `Sort by best-before dates` sits under the list.
- **Pick meals**: a count (`4 of 7 picked`) and the meals as checkbox rows on one panel; starting a new
  week sits in a closed `Start a new week` box under the list.
- **Meals and a meal's page**: an add box like the Planner's, then the meals as rows with their number
  of ingredients. A meal's page lists its ingredients (name in bold, then amount, shop and aisle in small
  grey text), with `Change` and `Delete` as quiet buttons, then the add-ingredient form, then a closed
  `Meal options` box for renaming and deleting.
- **Shopping list**: `Copy list` first, then one block per shop (a heading), and inside it an aisle
  heading and the items on a panel: name in bold, the amounts, and the meals it is for in small text.
- **Best-before dates**: `Speak the dates` (the main blue button), the box to type in, an example
  line, `Read the dates`; under it what was saved, an amber box for foods it could not match, then
  every food of the week with a date box, on one panel.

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

## Layout: app list and Privacy

The same top bar, with only the name `Apps` (a link to the app list) on the left. The page below is
centred, at most 48rem wide. Each app on the app list is a card: surface colour, 1px line, `rounded-xl`,
1rem padding.

## Icons

Outline icons drawn as inline SVG by `src/shared/Icon.tsx`, 24 by 24, `stroke="currentColor"`,
stroke width 2, round ends, always `aria-hidden="true"`. Text next to them, or an `aria-label` on the
button, carries the meaning. No icon font or package.

Icons by place: menu button `menu`; My Day `sun`; Important `star`; Planned `calendar`; each list `list`;
Focus plans `target`; Import and export `swap`; Summary `chart`; Settings `settings`; Guide `book`;
How it works `info`; For AI assistants `sparkle`; All apps `apps`; search `search`; repeating task `repeat`.
