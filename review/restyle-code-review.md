# Restyle code review

Reviewed: 2026-12-10, final round, `git diff trip-planner-and-review-fixes..planner-tailwind-restyle -- src`.

## Must fix

None.

## Should fix

- **Dismissing the Drive notice drops keyboard focus to the page body** (`src/App.tsx:98`).
  New, confirmed in the browser at all three sizes: focus the Dismiss button, press Enter, and the focused element is `BODY`.
  The button removes itself, so focus has nowhere to go; a keyboard or screen reader user starts again from the top of the page.
  Move focus to the planner's `main` (or back to the Use Google Drive button) when the notice is dismissed.
- **The search box keeps old text when the page changes from outside it** (`src/planner/TopBar.tsx:16`).
  Carried forward, confirmed again in the browser: after searching `number` and pressing Back, the page is My Day and the box still reads `number`.
  Fix without losing focus: reset the text when `query` changes, for example `const [seen, setSeen] = useState(props.query); if (props.query !== seen) { setSeen(props.query); setText(props.query) }`. The card's Shape would need the same change.
- **Escape leaves focus on a hidden menu link** (`src/planner/PlannerApp.tsx:88`).
  Carried forward, confirmed again: with focus on a link in the open drawer, Escape closes the drawer but focus stays on the now invisible link (Chrome later moves it to the page body).
  Return focus to the menu button when the menu closes by Escape or backdrop.
  The handler is on the planner `div`, so it fires only when focus is inside it; Safari on a Mac does not focus a button on click, so after clicking the menu button Escape does nothing there. A `keydown` listener on `document` while the menu is open would cover both.
- **The menu stays open after Back or Forward** (`src/planner/PlannerApp.tsx:52`).
  Carried forward, confirmed again: open the menu, navigate, press Back, and the planner still has `menu-open` with the drawer over the new page. Closing the menu when `route` changes would cover every case.
- **The open drawer does not hold the keyboard** (`src/planner/PlannerApp.tsx:238`).
  Carried forward, confirmed again: with the drawer open on a phone, Tab from the last menu link (All apps) goes to a text box in the dimmed page behind. Keep focus inside the drawer and the menu button while it is open, or mark the rest of the planner `inert`.
- **The drawer has no slide-out** (`src/styles.css:99`).
  Carried forward: `invisible` applies at once on close, so only the opening slides. `transition-[translate,visibility]` lets it slide both ways. Cosmetic.
- **Task row class names gain a double space** (`src/planner/TaskRow.tsx:20`).
  Carried forward: `['task', '', 'selected'].join(' ').trim()` gives `task  selected`. Harmless for the CSS; the old `.filter(Boolean)` was correct and simpler.

## Fixed since earlier rounds

- **The floating Drive notice covered the last controls with no way to close it** (round three's must-fix): the notice now holds a Dismiss button that clears it (`src/App.tsx:95`, `.notice` in `src/styles.css:221`).
  Confirmed in headless Chrome on a build of this branch, at 390 by 844, 768 by 1024 and 1280 by 800: after Use Google Drive in Settings the notice shows; the Dismiss button is inside the screen and on top (the element at its centre is the button), including over the open phone menu; it is reached by Shift+Tab from the search box (two presses), and Enter, Space and a mouse click each remove the notice.
  After dismissing, the controls the last round found covered are on top and tappable: Save key in Settings, the last task row's star on My Day, and Add step at the end of an open task's details panel.
- **The Drive notice pushing the sticky top bar down** (round two): the notice is `fixed` at the bottom and takes no room at the top.
- **The phone menu under an open task's details panel** (round one): the drawer is `z-40` and the backdrop `z-30`, above the panel's `z-20`.
- **Searching threw keyboard focus away** (round one): `TopBar` no longer has `key={query}`, so the box keeps focus after Enter.
- **Gemini suggestions bypassed `askGemini`** (round one): `suggest` calls `askGemini`, which trims the key and reports a failed reply, and clears `note` on success.
- **AreasEditor gated twice** (round one): only `SettingsView` gates it on extras now.

## Checked and fine

- No sideways scrolling at 390, 768 or 1280 pixels on My Day, Settings, a search, Import and export, Summary, Guide, the Apps page and the Privacy page, nor with a task's details panel open.
- The Repeat choice reaches the saved task: `AddTask` passes it, `actions.addTask` sets `extra.repeat` only when it is not `none`, and the add box resets to Never after a successful add.
- Search addresses round-trip (an empty search gives `#/planner/search?q=` and the "Type in the search box" text), opening or closing a task on the search page keeps `q`, and the search page has no add box.
- The closed phone drawer is `invisible`, so its links are out of the Tab order; `md:visible` brings it back on a computer. The menu button's `aria-controls`, `aria-expanded` and changing label are right, and every icon is `aria-hidden` beside text or a label.
- `npx tsc -b` passes; `npm test` passes (47 files, 285 tests); `npm run build` succeeds.
