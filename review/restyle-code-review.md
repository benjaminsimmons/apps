# Restyle code review

Reviewed: 2026-12-10, `git diff trip-planner-and-review-fixes..planner-tailwind-restyle -- src`.

## Must fix

- **The phone menu opens underneath an open task's details panel** (`src/styles.css:93` and `src/styles.css:174`).
  The drawer (`.sidebar`) and the details panel (`.detail`) are both `fixed` with `z-20`.
  The panel comes later in the page, so it is drawn on top.
  Below 64rem the panel is full width up to 28rem, so at 390 pixels it covers the whole drawer,
  and up to about 736 pixels it covers part of it (an 18rem drawer plus a 28rem panel).
  The backdrop (`z-10`, line 99) sits under the panel too.
  How a user hits it: on a phone, open a task, then tap the menu button.
  The icon turns to a cross but no menu appears; the menu links are still reachable by Tab, invisibly, behind the panel.
  Fix: give the open drawer a higher layer than the panel (for example `z-25` on `.sidebar` below `md`, backdrop above the panel), or close the panel's overlap while the menu is open.

- **Searching throws keyboard focus away** (`src/planner/PlannerApp.tsx:151`, `key={query}` on `TopBar`).
  Pressing Enter in the search box changes the address, `query` changes, and the key change unmounts the whole top bar, including the focused search box.
  Focus falls to the page body, and nothing announces the results (no code moves focus or announces anywhere: no `focus()` call in `src`).
  How a user hits it: a keyboard or screen-reader user searches; after Enter they are at the top of the document with no feedback, and must Tab back through the bar.
  The TopBar card asks for this key, so the fix touches `spec/cards/planner-TopBar.md` and `planner-PlannerApp.md` as well:
  keep the bar mounted and reset the box's text when `query` changes (for example a `useEffect` on `query`, or a key on the `<input>`'s form only when the query changes from outside the box).

- **The Gemini step suggestion was rewritten and lost its error handling** (`src/planner/PlannerApp.tsx:80` to `:115`).
  The restyle replaced `askGemini` (`src/shared/gemini.ts`) with a hand-written `fetch`, against the card's **suggest** rule.
  Three behaviours changed for the worse:
  it no longer checks `response.ok`, so a wrong or expired key (HTTP 400 or 403) shows "Gemini gave no answer." instead of the status,
  and a non-JSON error page shows a raw JSON parse error;
  it no longer trims the key;
  and it no longer clears `note` on success, so after one failure (for example offline) a later successful suggestion leaves the old error showing.
  How a user hits it: suggest steps with a bad key, fix the key, suggest again; the stale error stays on screen.
  The existing test (`tests/planner-PlannerApp.test.tsx:169`) only covers the happy path, so it still passes.
  Fix: restore `const answer = await askGemini(props.fetchFn, props.geminiKey, stepsPrompt(task)); actions.addSteps(task.id, parseSteps(answer)); setNote('')`.

## Should fix

- **Escape leaves focus nowhere** (`src/planner/PlannerApp.tsx:66`).
  If focus is on a link inside the drawer when Escape is pressed, the drawer turns `invisible` and focus drops to the body.
  Return focus to the menu button when the menu closes by Escape or backdrop.
  Also, the handler is on the planner `div`, so it only fires when focus is inside it; Safari on a Mac does not focus a button on click, so after clicking the menu button Escape does nothing there. A `keydown` listener on `document` while the menu is open would cover both.
- **The menu stays open after Back or Forward** (`src/planner/PlannerApp.tsx:61`).
  Only menu links, the backdrop, Escape and search close it; a route change by the browser's Back button leaves the drawer over the new page. Closing it when `route` changes would cover every case.
- **The drawer has no slide-out** (`src/styles.css:93`).
  `invisible` applies at once on close, so only the opening slides. Adding `visibility` to the transition (`transition-[translate,visibility]`) lets it slide both ways. Cosmetic.
- **AreasEditor is gated twice** (`src/planner/PlannerApp.tsx:139`).
  `SettingsView` already shows its children only when extras are on (`src/planner/SettingsView.tsx:56`); the added `data.settings.extras &&` is redundant and departs from the card's Shape.
- **Task row class names gain a double space** (`src/planner/TaskRow.tsx:20`).
  `['task', '', 'selected'].join(' ').trim()` gives `task  selected`. Harmless for the CSS, but the old `.filter(Boolean)` was correct and simpler.

## Checked and fine

- The phone drawer, when closed, is `invisible` as well as moved off screen (`src/styles.css:93`), so its links are out of the Tab order; `md:visible` brings it back on a computer.
- Search addresses round-trip: `routeHash` builds `q` with `URLSearchParams` and `parseHash` decodes it (`src/shared/router.ts`), so `&`, `#`, `?` and spaces survive; opening and closing a task on the search page keeps `q` (`PlannerApp.tsx` `open` and `close`).
- The Repeat choice reaches the saved task: `AddTask` passes it, `actions.addTask` sets `extra.repeat` only when not `none`, and `tasks.addTask` spreads it over the defaults; completing a repeating task with no due date falls back to today (`src/planner/tasks.ts:120`).
- No duplicate ids: `search`, `planner-menu`, `add-task` and `add-repeat` each appear once per page; the menu button's `aria-controls`, `aria-expanded` and changing `aria-label` are correct, and every icon is `aria-hidden` with text or a label beside it.
- `.planner-body:has(> .detail)` matches the real markup (`<aside className="detail">` is a direct child), so the three-column layout at 64rem works; the top bar (`z-30`) stays above the drawer and the panel at all widths, so the menu button is always reachable.
- `npx tsc -b` passes and `npm test` passes (47 files, 280 tests).
