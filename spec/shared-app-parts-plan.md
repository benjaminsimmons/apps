# Shared app parts: build plan and changes to existing cards

From the four "Must fix" pieces in `review/menu-architecture-review.md`: the date helpers, the save-state top bar,
the settings page and the backup file save, each written once in `src/shared` instead of once per app.
Only cards, tests, `spec/queue.txt` and this file change; the local model rebuilds `src/` from them.

## New cards

| Card | File | Test | What it holds |
|---|---|---|---|
| `shared-dates.md` | `src/shared/dates.ts` | `tests/shared-dates.test.ts` | `DateString`, `isValidDate`, `todayString`, `addDays` (from the Planner's `dates.ts`) and `dayLabel` (from the Trip planner's `views.ts`), same behaviour |
| `shared-TopBar.md` | `src/shared/TopBar.tsx` | `tests/shared-TopBar.test.tsx` | `SaveState`, declared once, and `TopBar` taking `brand`, `brandHref`, `controls` and an optional `children` slot (the Planner's search box goes there) |
| `shared-SettingsView.md` | `src/shared/SettingsView.tsx` | `tests/shared-SettingsView.test.tsx` | the storage choices and Gemini key form, taking `things`, `aiHelp` and `keyInputId` |
| `shared-persist.md` | `src/shared/persist.ts` | `tests/shared-persist.test.ts` | `DataFile<T>`, `loadFile`, `saveFile`: read, merge, and keep an unreadable file before replacing it |

Every new card's Shape is the whole file, copied from today's passing code with only the app-specific strings
made into parameters.

## Changed cards (26), each rebuilt by the queue

Date helpers:
- `planner-dates.md`: re-exports `isValidDate`, `todayString`, `addDays` from shared, so the Planner's own files and their imports do not change; the four moved rules and tests now live in `shared-dates`, replaced by one `re-exports` rule and test.
- `planner-types.md`, `trip-types.md`, `menu-types.md`: `DateString` is imported from shared and re-exported, no longer declared three times.
- `trip-views.md`: `dayLabel` is imported from shared and no longer exported here; its `day-label` rule and test move to `shared-dates`.
- `trip-trips.md`, `trip-bookings.md`, `trip-emailRead.md`: import the date helpers from shared, not from the Planner's folder.
- `menu-week.md`, `menu-phrase.md`, `menu-speechAi.md`, `menu-views.md`: the same; `menu-views` also takes `dayLabel` from shared instead of the Trip planner's folder.
- `menu-PickView.md`, `menu-WeekView.md`, `menu-DatesView.md`: `dayLabel` from shared instead of the Trip planner's `views.ts`.

Top bar and save state:
- `menu-MenuTopBar.md`, `trip-TripTopBar.md`: now a one-line wrapper over the shared `TopBar` with the app's name, link and menu id; exported names, props and tests unchanged.
- `planner-TopBar.md`: keeps its search state and passes the search form as the shared bar's `children`; props and tests unchanged.
- `menu-useMenu.md`, `trip-useTrips.md`, `planner-usePlanner.md`: import `SaveState` from shared instead of declaring it (no file imported it from the hooks once the bars changed). `useMenu` and `useTrips` also take `todayString` from shared.

Settings page:
- `menu-MenuSettingsView.md`, `trip-TripSettingsView.md`: now a one-line wrapper over the shared `SettingsView` with the app's noun, AI-helper paragraph and key-box id; exported names, props and tests unchanged.

Backup file save:
- `menu-persist.md`, `trip-persist.md`, `planner-persist.md`: a `DataFile` description and two one-line wrappers that keep `DATA_FILE`, `UNREADABLE_FILE`, `SAVE_BLOCKED`, `loadData` and `saveData`; tests unchanged.

Tests changed: `tests/planner-dates.test.ts` (moved rules replaced by `re-exports`), `tests/trip-views.test.ts`
(`day-label` moved to the shared test) and `tests/menu-week.test.ts` (its import-line check now expects
`'../shared/dates.ts'`). No other test changes.

The App pages (`MenuApp`, `TripApp`, `PlannerApp`) are not changed: the wrappers keep the names they import, so
those three large cards are not rebuilt.

## Queue

The four shared cards go straight after `googleAuth.md` and before `planner-types.md`, the first card that needs
them. The 26 changed cards stay where they are; the queue rebuilds each one because its card or test changed.
They are also listed, as comment lines in build order, at the end of `spec/queue.txt`. Between one rebuild and the
next a file that has not been rebuilt yet may not typecheck (for example `MenuTopBar.tsx` after `useMenu.ts` stops
exporting `SaveState`); every such file is on the list and is rebuilt later in the same pass.

## Lines removed

Measured on a scratch copy with every card change applied by hand: about 330 lines removed and 100 added in the
app folders, against 176 lines in the four new shared files. That is roughly 60 fewer lines today, and the
Exercise planner can use the four shared files instead of copying about 150 lines a fourth time.

| File | Lines now | Lines after |
|---|---|---|
| `src/planner/dates.ts` | 157 | 114 |
| `src/trip/views.ts` | 145 | 125 |
| `src/menu/MenuTopBar.tsx`, `src/trip/TripTopBar.tsx` | 24 each | 12 each |
| `src/planner/TopBar.tsx` | 35 | 27 |
| `src/menu/MenuSettingsView.tsx`, `src/trip/TripSettingsView.tsx` | 67 each | 19 each |
| `src/menu/persist.ts`, `src/trip/persist.ts`, `src/planner/persist.ts` | 42, 41, 45 | 27, 27, 29 |

## Behaviour that changes on purpose

- `saveFile` puts only the `parse` call inside its `try`. Today's three copies also caught a failed write or merge
  and reported it as an unreadable file (rejecting with the "has not saved over them" message, or, with
  `replaceUnreadable`, copying the good file to `*.unreadable.json` first). A failed write now rejects with the
  store's own error. The cards already said "when the file cannot be read as a backup"; the shared test
  `save-write-fails` pins it.
- The Planner's blocked save now rejects with `PlannerError(SAVE_BLOCKED)`, as its card always said; the code had
  a plain `Error`. Nothing checks the class (the save only sets the state to `Not saved`).

## Left out, and why

- **Planner's settings page stays its own.** It has a planning-extras section between the storage and AI parts,
  no `div.choices` wrapper, a plain (not `secondary`) Remove key button and the key-box id `gemini-key`. Fitting it
  into the shared page needs a slot in the middle plus switches for the wrapper and the class, which is the
  contortion the review warned against.
- **`MenuTopBar.tsx` and `TripTopBar.tsx` are kept as wrappers, not deleted**, and the same for the two settings
  files. Deleting them means rebuilding `MenuApp`, `TripApp` and their tests, the largest cards in the repo, for
  about 20 more lines.
- **No `children` slot on the shared settings page.** No app needs one once the Planner keeps its own page.
- **The Planner's own files keep importing `./dates.ts`** (re-exports), so seven Planner cards that use them need no rebuild.
- The "Should fix later" items in the review (generic data hook, backup parser helpers, app shell, navigation
  list, transfer page, text pages) are not part of this change.

## Checked

- Each new shared card's Shape code, written into a scratch copy outside the repository, passes its own test.
- With every card change applied by hand to that scratch copy: all 106 test files (704 tests) pass, `tsc -b` gives
  no errors and `eslint` gives no errors (the 13 warnings are in files this change does not touch).
- The browser tests in `e2e/` were not run.
