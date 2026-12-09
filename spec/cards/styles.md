# styles.css

**File:** `src/styles.css`
**Tests:** none
**Depends on:** `src/planner/PlannerApp.tsx`, `src/planner/Sidebar.tsx`, `src/planner/TaskRow.tsx`, `src/planner/TaskView.tsx`, `src/planner/DetailPanel.tsx`, `src/home/Launcher.tsx`

## Purpose
The look of the apps: calm and readable like Microsoft To Do, usable by keyboard and on a phone. Checked by the browser tests (accessibility at phone width) and Lighthouse.

## Interface
Plain CSS, no imports, no frameworks. Reply with the CSS in one code block.

## Rules
- **palette**: define on `:root`: `--ink: #1b2330`, `--muted: #4b5566`, `--accent: #2f5fb3`, `--accent-ink: #ffffff`, `--danger: #a1261b`, `--surface: #ffffff`, `--page: #f4f6fa`, `--line: #cdd4df`, `--star: #8a5a00`. Use only these colours, so text contrast stays at least 4.5 to 1.
- **base**: `body` uses a system font stack (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`), 16px, line height 1.5, `color: var(--ink)`, `background: var(--page)`, margin 0. `*, *::before, *::after` use `box-sizing: border-box`.
- **focus**: every `a`, `button`, `input`, `select`, `textarea` and `summary` shows `outline: 3px solid var(--accent); outline-offset: 2px` on `:focus-visible`.
- **page**: `.page` is centred, at most 48rem wide, with 1rem padding.
- **planner-layout**: `.planner` is a single column on narrow screens. From 48rem wide it is a grid with a 16rem sidebar and the main area; from 72rem wide a third 22rem column holds `.detail`. `.planner-main` and `.detail` have 1rem padding; `.sidebar` has 1rem padding, `var(--surface)` background and a `var(--line)` border on its right on wide screens.
- **sidebar**: `.sidebar ul` has no bullets and no padding; its links are block links at least 44px tall, `var(--ink)` coloured, no underline, with the `.count` pushed to the right; `a[aria-current="page"]` has a `var(--page)` background and bold text. `.sidebar .area` is small and `var(--muted)`.
- **forms**: inputs, selects and textareas are full width (except checkboxes), at least 44px tall, with a `var(--line)` border, 0.5rem padding and rounded corners. Labels are block, bold, with a small gap below. `.add-task` shows its input and button side by side.
- **buttons**: buttons are at least 44px tall, rounded, `var(--accent)` background, `var(--accent-ink)` text, no border, 0 1rem padding. `.title` buttons and `.star` buttons have no background: `.title` is `var(--ink)`, left aligned, filling the row; `.star` is `var(--star)` and 1.25rem.
- **tasks**: `.tasks` has no bullets and no padding; each `.task` is a row (flex, wrap, centred, gap 0.5rem) with a `var(--surface)` background, rounded, with 0.25rem 0.5rem padding and a gap between tasks; its checkbox is 1.4rem round (`border-radius: 50%`, `accent-color: var(--accent)`); `.task.done .title` has a line through it and `var(--muted)` colour; `.task.selected` has a 2px `var(--accent)` outline; `.meta` is on its own line, small, `var(--muted)`; `.due.overdue` is `var(--danger)` and bold.
- **messages**: `.message` and `[role="alert"]` are `var(--danger)` with a light `var(--danger)` border and padding; `.notice` has a `var(--line)` border and padding; `.empty` and `.subtitle` are `var(--muted)`.
- **tables**: tables are full width with collapsed borders; cells have a `var(--line)` bottom border and 0.25rem padding.
- **cards**: `.app-cards` has no bullets; each `li` is a `var(--surface)` card with 1rem padding, rounded, with a `var(--line)` border.
- **count**: `.count` is a small rounded pill with `var(--page)` background.

## Out of scope
Dark mode, animations, web fonts.
