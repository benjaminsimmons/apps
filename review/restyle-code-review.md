# Restyle code review

Reviewed: 2026-12-10, third round, `git diff trip-planner-and-review-fixes..planner-tailwind-restyle -- src`.

## Must fix

- **The "Google Drive is not ready" notice now floats over the bottom of every page, menu and details panel, and it cannot be dismissed, so the last controls on each are hidden for the rest of the session** (`src/styles.css:222`, `src/App.tsx:72`).
  The notice is `fixed bottom-4 z-50`, 122 pixels tall on a 390-pixel phone (706 to 828 pixels down an 844-pixel screen), and above everything else.
  It has no Dismiss button and stays until the user picks another store in Settings.
  Nothing below it makes room for it: the page, the drawer and the details panel end at the bottom of the screen, so when each is scrolled as far as it goes, its last 120 or so pixels sit under the notice.
  How a user hits it, confirmed in a headless Chrome on a build of this branch: in Settings, tap Use Google Drive, then scroll each place to the end and tap the last controls.
  At 390 by 844, these are under the notice (the tap lands on the notice): the Gemini key box and Save key on Settings; the last two task rows on My Day (their tick circle, title and star); Add step and its text box at the end of an open task's details panel; the All apps link at the end of the open menu.
  At 768 by 1024, the last two rows' title and star.
  At 1280 by 800, the last two rows' star, and Add step and its box in the details column on the right.
  Fix: give the notice a Dismiss button that clears it (as the error `.message` has), so the user can always get it out of the way;
  or put it back in the page flow below the top bar (inside the planner's `main`, which the earlier fix suggested) so it takes room instead of covering it.
  Either way the browser test added for the round-two fix should also check a control at the end of a scrolled page is not under the notice.

## Should fix

- **The search box keeps old text when the page changes from outside it** (`src/planner/TopBar.tsx:16`).
  Carried forward, confirmed again in the browser: after searching `milk` and pressing Back, the page is My Day and the box still reads `milk`.
  Fix without losing focus: reset the text when `query` changes, for example `const [seen, setSeen] = useState(props.query); if (props.query !== seen) { setSeen(props.query); setText(props.query) }`. The card's Shape would need the same change.
- **Escape leaves focus nowhere** (`src/planner/PlannerApp.tsx:88`).
  Carried forward, confirmed again: with focus on a link in the open drawer, Escape closes it and focus drops to the page body.
  Return focus to the menu button when the menu closes by Escape or backdrop.
  The handler is on the planner `div`, so it fires only when focus is inside it; Safari on a Mac does not focus a button on click, so after clicking the menu button Escape does nothing there. A `keydown` listener on `document` while the menu is open would cover both.
- **The menu stays open after Back or Forward** (`src/planner/PlannerApp.tsx:52`).
  Carried forward, confirmed again: open the menu, press Back, and the planner still has `menu-open` with the drawer over the new page. Closing the menu when `route` changes would cover every case.
- **The open drawer does not hold the keyboard** (`src/planner/PlannerApp.tsx:238`).
  Carried forward: while the drawer and backdrop cover the page, Tab carries on from the last menu link into the dimmed page behind. Keep focus inside the drawer and the menu button while it is open, or mark the rest of the planner `inert`.
- **The drawer has no slide-out** (`src/styles.css:99`).
  Carried forward: `invisible` applies at once on close, so only the opening slides. `transition-[translate,visibility]` lets it slide both ways. Cosmetic.
- **Task row class names gain a double space** (`src/planner/TaskRow.tsx:20`).
  Carried forward: `['task', '', 'selected'].join(' ').trim()` gives `task  selected`. Harmless for the CSS; the old `.filter(Boolean)` was correct and simpler.

## Fixed since earlier rounds

- **The Drive notice pushing the sticky top bar down** (round two's must-fix): the notice is now `fixed` at the bottom, so it takes no room at the top. Confirmed in the browser at 390 by 844 with the notice showing: the top bar stays at the top, and an open task's Close button and the menu's Close menu button are below the bar and reachable. The new layout covers other controls instead (see Must fix).
- **The phone menu under an open task's details panel** (round one): the drawer is `z-40` and the backdrop `z-30`, above the panel's `z-20`.
- **Searching threw keyboard focus away** (round one): `TopBar` no longer has `key={query}`, so the box keeps focus after Enter.
- **Gemini suggestions bypassed `askGemini`** (round one): `suggest` calls `askGemini`, which trims the key and reports a failed reply, and clears `note` on success.
- **AreasEditor gated twice** (round one): only `SettingsView` gates it on extras now.

## Checked and fine

- The Repeat choice reaches the saved task: `AddTask` passes it, `actions.addTask` sets `extra.repeat` only when it is not `none`, and the add box resets to Never after a successful add.
- Search addresses round-trip, and opening or closing a task on the search page keeps `q`; the search page has no add box.
- The closed phone drawer is `invisible`, so its links are out of the Tab order; `md:visible` brings it back on a computer. The menu button's `aria-controls`, `aria-expanded` and changing label are right, and every icon is `aria-hidden` beside text or a label.
- The Apps and Privacy pages' top bars are plain headers with a home link; the notice does not cover the Privacy link at the end of the Apps page on a phone.
- `npx tsc -b` passes; `npm test` passes (47 files, 285 tests); `npm run build` succeeds.
