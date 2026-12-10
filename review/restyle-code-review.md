# Restyle code review

Reviewed: 2026-12-10, second round, `git diff trip-planner-and-review-fixes..planner-tailwind-restyle -- src`.

## Must fix

- **When the "Google Drive is not ready" notice is showing, the top bar is pushed down and the phone overlays are drawn over it or under it, hiding the controls** (`src/App.tsx:72`, `src/styles.css:66`, `:99`, `:105`, `:210`).
  The notice is an ordinary paragraph above the planner, so the sticky top bar starts below it (at 154 pixels on a 390-pixel phone) and only reaches the top after the page scrolls that far.
  The drawer, the backdrop and the details panel are `fixed` at `top-14` (56 pixels), so they assume the bar is at the very top.
  The notice stays for the rest of the session once it appears (it is App state, cleared only by choosing another store).
  How a user hits it, confirmed in a headless Chrome at 390 by 844 on a build of this branch:
  on a phone, go to Settings and tap Use Google Drive (always shows the notice, since `GOOGLE_CLIENT_ID` is empty);
  then open a task: the details panel's `Close` button (184 to 228 pixels) sits under the top bar (`z-30` over the panel's `z-20`), so tapping it taps the bar;
  the page can scroll only 16 pixels, not enough to uncover it.
  Open the menu instead: the drawer (`z-40`) is drawn over the top bar and covers the menu button, so the cross that should close it cannot be tapped (the backdrop and Escape still close it).
  Fix: keep the bar at the top whatever is above it, for example render the notice inside the page below the bar (inside `main`, or after the `header`), or put it inside the sticky header; the `fixed top-14` overlays then line up with the bar again.

## Should fix

- **The search box keeps old text when the page changes from outside it** (`src/planner/TopBar.tsx:16`).
  The box takes `query` only when the bar first appears (as its card now says), so after searching `milk` and then picking My Day from the menu, or pressing Back, the box still reads `milk` while the page shows something else; Back from one search to an earlier one shows the wrong words above the results.
  Confirmed in the browser: after Back from `#/planner/search?q=milk` the page is My Day and the box still says `milk`.
  Fix without losing focus: reset the text when `query` changes, for example `const [seen, setSeen] = useState(props.query); if (props.query !== seen) { setSeen(props.query); setText(props.query) }`. The card's Shape would need the same change.
- **Escape leaves focus nowhere** (`src/planner/PlannerApp.tsx:88`).
  Carried forward, confirmed in the browser: with focus on a link in the open drawer, Escape makes the drawer `invisible` and focus drops to the page body.
  Return focus to the menu button when the menu closes by Escape or backdrop.
  The handler is also on the planner `div`, so it only fires when focus is inside it; Safari on a Mac does not focus a button on click, so after clicking the menu button Escape does nothing there. A `keydown` listener on `document` while the menu is open would cover both.
- **The menu stays open after Back or Forward** (`src/planner/PlannerApp.tsx:50`).
  Carried forward, confirmed in the browser: open the menu, press Back, and the planner still has `menu-open` with the drawer over the new page. Closing the menu when `route` changes would cover every case.
- **The open drawer does not hold the keyboard** (`src/planner/PlannerApp.tsx:241`).
  While the drawer and backdrop cover the page, Tab carries on from the last menu link into the dimmed page behind, which a sighted keyboard user cannot see. Either keep focus inside the drawer and the menu button while it is open, or mark the rest of the body `inert` while open.
- **The drawer has no slide-out** (`src/styles.css:99`).
  Carried forward: `invisible` applies at once on close, so only the opening slides. Adding `visibility` to the transition (`transition-[translate,visibility]`) lets it slide both ways. Cosmetic.
- **Task row class names gain a double space** (`src/planner/TaskRow.tsx:20`).
  Carried forward: `['task', '', 'selected'].join(' ').trim()` gives `task  selected`. Harmless for the CSS, but the old `.filter(Boolean)` was correct and simpler.

## Fixed since the first round

- **The phone menu under an open task's details panel**: the drawer is now `z-40` and the backdrop `z-30`, both above the panel's `z-20` (`src/styles.css:99`, `:105`, `:210`). Confirmed in the browser at 390 pixels with a task open: the point inside the drawer hits the `sidebar`, and the right of the screen hits the `backdrop`, not the panel.
- **Searching threw keyboard focus away**: `TopBar` no longer has `key={query}` (`src/planner/PlannerApp.tsx:230`). Confirmed in the browser: after typing `milk` and Enter, the address is `#/planner/search?q=milk` and the focused element is still `#search`.
- **Gemini suggestions bypassed `askGemini`**: `suggest` now calls `askGemini(fetchFn, geminiKey, stepsPrompt(task))`, which trims the key and throws `Gemini error <status>` when the reply is not OK, and clears `note` on success before adding the steps (`src/planner/PlannerApp.tsx:66` to `:77`, `src/shared/gemini.ts:24`).
- **AreasEditor gated twice**: the extra `data.settings.extras &&` is gone; `SettingsView` alone shows it when extras are on.

## Checked and fine

- The closed phone drawer is `invisible` as well as moved off screen (`src/styles.css:99`), so its links are out of the Tab order; `md:visible` brings it back on a computer. The open drawer is `w-72` (18rem, at most 85% of the screen) as the design says.
- No horizontal scrolling at 390, 600, 768, 900, 1024 and 1280 pixels (measured in the browser). The three-column layout at 64rem matches the markup: `.planner-body:has(> .detail)` and `<aside className="detail">` is a direct child.
- Search addresses round-trip through `routeHash` and `parseHash`; opening and closing a task on the search page keeps `q`; the search page has no add box and the blank-query texts match the card.
- The Repeat choice reaches the saved task: `AddTask` passes it, `actions.addTask` sets `extra.repeat` only when not `none`, and the add box resets to `Never` after a successful add.
- No duplicate ids (`search`, `planner-menu`, `add-task`, `add-repeat`, `new-list` each appear once per page); the menu button's `aria-controls`, `aria-expanded` and changing `aria-label` are correct; every icon is `aria-hidden` with text or a label beside it; the `sr-only` search label is a utility, so it beats the base `label` style.
- `npx tsc -b` passes and `npm test` passes (47 files, 284 tests).
