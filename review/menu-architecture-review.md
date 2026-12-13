# Menu planner architecture review

Scope: `src/menu` compared with `src/trip`, `src/planner` and `src/shared`, on branch `menu-planner`. Line counts are approximate; the "lines removed" figure is per app copy, so the Exercise planner would add the same again.

## Must fix

None. The four pieces below moved into `src/shared` on branch `shared-app-parts` (`src/shared/dates.ts`, `TopBar.tsx`, `SettingsView.tsx`, `persist.ts`), built by Qwen from cards; 704 unit and 45 browser tests pass. The Planner's settings page keeps its own file because it has a planning section the others lack; that is listed under Should fix later.

## Done on branch shared-app-parts

**Shared date helpers (one home for isValidDate, todayString, addDays, dayLabel)**

Evidence:
- Menu imports date helpers from the Planner app: `src/menu/useMenu.ts:3`, `src/menu/speechAi.ts:1`, `src/menu/views.ts:3`, `src/menu/week.ts:2`, `src/menu/phrase.ts:1` (all `../planner/dates.ts`).
- Menu imports `dayLabel` from the Trip app: `src/menu/views.ts:4`, `src/menu/PickView.tsx:2`, `src/menu/DatesView.tsx:2`, `src/menu/WeekView.tsx:2`, `src/menu/WeekView.tsx` (all `../trip/views.ts`).
- Trip does the same: `src/trip/trips.ts:3`, `src/trip/views.ts:3`, `src/trip/emailRead.ts:1`, `src/trip/useTrips.ts:5`, `src/trip/bookings.ts:4` all import `../planner/dates.ts`.
- `isValidDate`, `todayString`, `addDays` live at `src/planner/dates.ts:3,25,32`; `dayLabel` lives in a Trip view file at `src/trip/views.ts:33`. The `DateString = string` alias is declared three times (`src/planner/types.ts:4`, `src/trip/types.ts:4`, `src/menu/types.ts:4`).
- The Exercise planner will need all four; today that means a third app reaching into two other apps' folders.

Proposed change: new `src/shared/dates.ts`.
- `export type DateString = string`
- `export function isValidDate(value: string): boolean`
- `export function todayString(now?: Date): DateString`
- `export function addDays(date: DateString, days: number): DateString`
- `export function dayLabel(date: DateString): string`
- Move the four functions (about 70 lines) out of `src/planner/dates.ts` and `src/trip/views.ts`. Leave the planner-only helpers (`isOverdue`, `formatDue`, `nextDate`) in `src/planner/dates.ts`, which re-exports or imports from shared.
- Each app's `types.ts` re-exports `DateString` from shared (3 lines changed, no duplicate declaration).
- Importers to change: all of the Menu, Trip and Planner files listed above (about 16 import lines). Net effect: no app imports another app's folder, and the existing date tests move to `tests/shared`.

**Shared save-state top bar (brand, menu button, save state, all-apps link)**

Evidence:
- `src/menu/MenuTopBar.tsx:11-24` and `src/trip/TripTopBar.tsx:11-24` are identical except for three strings: `aria-controls` ("menu-nav" / "trip-menu"), brand href (`#/menu` / `#/trip`) and brand text. `src/planner/TopBar.tsx:15-35` is the same markup plus a search form.
- The `SaveState` type and the "Saved / Saving… / Not saved" mapping are repeated in all three (`src/menu/MenuTopBar.tsx:12`, `src/trip/TripTopBar.tsx:12`, `src/planner/TopBar.tsx:18`).

Proposed change: new `src/shared/TopBar.tsx`.
- `export type SaveState = 'saved' | 'saving' | 'failed'`
- `export function TopBar(props: { menuOpen: boolean; onMenu: () => void; saveState: SaveState; brand: string; brandHref: string; controls: string; children?: ReactNode }): JSX.Element` — `children` renders between the brand and the save state, which is where the Planner search form goes.
- Imported by `MenuApp.tsx`, `TripApp.tsx`, `PlannerApp.tsx`; `MenuTopBar.tsx` and `TripTopBar.tsx` are deleted (about 48 lines removed; Planner's `TopBar.tsx` shrinks by about 10).
- `SaveState` moves out of `useMenu.ts`, `useTrips.ts` and `usePlanner.ts`.

**Shared settings page (storage choice plus Gemini key form)**

Evidence:
- `src/menu/MenuSettingsView.tsx:14-66` and `src/trip/TripSettingsView.tsx:15-66` are the same 52 lines. Differences: the noun ("meals" / "trips", lines 34 and 36), the one-sentence explanation of what the AI helper does (line 49), the input id (`menu-gemini-key` / `trip-gemini-key`, line 52) and `props.onUseDrive !== null` versus truthiness (line 43 / 43). The props interface is identical (`:3-12` / `:4-13`).
- `src/planner/SettingsView.tsx` (85 lines) has the same props and the same key form, plus extra children; it can take the same component.
- The Gemini key handling (trim, "Paste your key into the box first.", "Key saved.", remove key) is therefore written three times.

Proposed change: new `src/shared/SettingsView.tsx`.
- `export interface SettingsViewProps { storeLabel: string; canUseFolder: boolean; onUseBrowser: () => void; onUseFolder: () => void; onUseDrive: (() => void) | null; hasGeminiKey: boolean; onGeminiKey: (key: string) => void; things: string; aiHelp: ReactNode; idPrefix: string; children?: ReactNode }`
- `export function SettingsView(props: SettingsViewProps): JSX.Element`
- `things` is the plural noun ("meals", "trips", "tasks") used in the two storage headings; `aiHelp` is the app's own AI-helper sentence; `children` is for app-specific extras such as the Planner's.
- Imported by `MenuApp.tsx`, `TripApp.tsx`, `PlannerApp.tsx`. About 52 + 52 lines removed now, 85 more once Planner is moved. Keep the component tests with their current labels and ids.

**Shared backup file save (persist.ts load/save with unreadable-file protection)**

Evidence:
- `src/menu/persist.ts:11-42`, `src/trip/persist.ts:11-41` and `src/planner/persist.ts:8-45` are the same algorithm: read, null means write, otherwise parse, merge, write; on a parse failure either throw the "has not saved over them" error or, with `replaceUnreadable`, keep the bad text in `<name>.unreadable.json` and write fresh. Only the file name, the empty value, the error class and the message differ.
- Exercise would copy about 35 lines a fourth time; a fix to one copy (for example the safety rule that an unreadable file is never overwritten) would have to be made four times.

Proposed change: new `src/shared/persist.ts`.
- `export interface DataFile<T> { file: string; unreadableFile: string; empty: () => T; parse: (text: string) => T; serialise: (data: T) => string; merge: (mine: T, stored: T) => T; blocked: () => Error }`
- `export async function loadFile<T>(store: TextStore, spec: DataFile<T>): Promise<T>`
- `export async function saveFile<T>(store: TextStore, spec: DataFile<T>, data: T, replaceUnreadable?: boolean): Promise<T>`
- `src/menu/persist.ts`, `src/trip/persist.ts` and `src/planner/persist.ts` each shrink to a spec object and two one-line wrappers that keep the current exported names (`DATA_FILE`, `UNREADABLE_FILE`, `SAVE_BLOCKED`, `loadData`, `saveData`), so tests and hooks do not change. About 30 lines removed per app.

## Should fix later

**Planner settings page onto the shared page.** It has a planning-extras section in the middle and a different key-box id, so it did not fit the shared page without contortion.


**Generic data hook (useMenu, useTrips, usePlanner)**

Evidence:
- `src/menu/useMenu.ts:29-85` against `src/trip/useTrips.ts`: a text diff after renaming shows only the rename, the order of declarations and the load-failure text. Load, first-load versus merge on reload, save queue, `run`, error-to-message and `clearMessage` are the same 55 lines. `systemClock` (`src/menu/useMenu.ts:9-11`), `SaveState` and `LOAD_FAILED` are each defined per app.
- Why not in the first batch: it is a hook with generics over the data type, the error class and the file spec. It is cheap once the persist spec above exists, but it touches the one piece of code that decides whether data is lost, so it wants its own review and the tests of all three apps.

Proposed change: `src/shared/useStoredData.ts` taking the spec from the shared persist file plus `empty`, `merge`, `isAppError` and `loadFailed`, returning `{ data, loaded, message, saveState, run, clearMessage }`. Each app's `useX` becomes about 10 lines that add `today`. About 50 lines removed per app.

**Generic backup parser helpers and the restore action**

Evidence:
- `src/menu/transfer.ts:11-159` and `src/trip/transfer.ts:11-152` validate the file with a long run of `if (typeof x.id !== 'string') throw new XError(BAD_BACKUP)` checks (about 130 lines in Menu). Every app repeats the same record base check (`id`, `updatedAt`, optional `deleted`).
- `restore()` in `src/menu/actions.ts:80-` and `src/trip/actions.ts:70-` is the same "stamp every record with now and merge it first so the backup wins" logic, with different arrays.

Proposed change: small guards in `src/shared/records.ts` (`isRecord`, `hasString(obj, key)`, `isRec`) so a parser is a list of field checks, and a `stampAll(records, now)` helper. Not a must-fix: the field lists differ and the checks are not identical, so a mistake in the abstraction is easy. Collapses each parser to about 40 lines.

**Generic app shell (layout, drawer, message banner, route to page)**

Evidence:
- `src/menu/MenuApp.tsx:56-62,69,188-206` and `src/trip/TripApp.tsx` share: the open-drawer state, the Escape-closes-drawer handler, the backdrop, `<main id="main" className="planner-main">`, the failed-save banner, the dismissable message banner, the known-pages check and the clear-message-on-navigation effect. The outer CSS classes are still called `planner`, `planner-body` and `planner-main` (`src/menu/MenuApp.tsx:189,191,199`) in a non-Planner app.
- The Exercise planner will copy about 40 lines of this.

Proposed change: `src/shared/AppShell.tsx` with props `{ topBar, nav, message, saveFailedText, children }` and the drawer state kept inside, plus a `useKnownPage(route, known, fallback)` hook. Needs a CSS class rename (`planner*` to `app*`) and the end-to-end suites, so it deserves its own backlog item.

**Generic navigation list**

Evidence:
- `src/menu/MenuNav.tsx:16-24` and the nav in Trip and Planner build the same `<li><a aria-current onClick>` item with icon, name and count. The `more` list (Import and export, Settings, Guide, How it works, All apps) is the same five entries in each app apart from the href prefix (`src/menu/MenuNav.tsx:35-39`).

Proposed change: `src/shared/Nav.tsx` with `NavItem` and a `commonLinks(app: string)` helper. Moderate gain (about 25 lines per app); do together with the shell.

**Generic transfer page**

Evidence:
- `src/menu/MenuTransferView.tsx:11-49` and the backup half of `src/trip/TripTransferView.tsx` and `src/planner/TransferView.tsx` are the same pick-file, confirm, restore, report flow. Differences: the noun ("meal" / "trip" / "task"), the file input id, and the extras (Trip import format, Planner CSV and paste).

Proposed change: `src/shared/BackupSection.tsx` taking `{ noun, idPrefix, onExport, onRestore, message }`, used inside each app's transfer page. About 40 lines per app. Later, because Trip and Planner add extra sections around it and the three pages need their tests aligned first.

**Guide and How it works pages share structure only**

Evidence:
- `src/menu/MenuGuideView.tsx:3-72` and `src/menu/MenuHowItWorksView.tsx:3-60` render a list of `{ heading, paragraphs }` sections; Trip has the same shape (`src/trip/TripGuideView.tsx`, `src/trip/TripHowItWorksView.tsx`). The renderer is about 10 lines; the content is app-specific.

Proposed change: a `src/shared/TextPage.tsx` taking `{ title, sections }`. Saves little, but gives the Exercise planner a 5-line page instead of a copy.

## Fine as is

**Menu uses `src/shared` correctly for what already exists**

Evidence: `src/menu/transfer.ts:3` and `src/menu/MenuApp.tsx:9` use `mergeRecords` and `live` from `src/shared/records.ts`; `MenuApp.tsx:3-8` uses `routeHash`, `TextStore`, `newId`, `downloadText`, `askGemini`; the Gemini key itself is held once in `src/App.tsx:83,104` and passed to every app. No reimplementation of these found in `src/menu`.

**Menu-only speech, matching and ordering code**

Evidence: `src/menu/speech.ts`, `src/menu/speechAi.ts`, `src/menu/phrase.ts`, `src/menu/match.ts`, `src/menu/order.ts`, `src/menu/shopping.ts`, `src/menu/week.ts`. Only Menu listens for spoken dates and groups a shopping list; nothing like it exists elsewhere. The Gemini prompt and reply parser (`src/menu/speechAi.ts`) sit beside the shared `askGemini` call, the same split Trip uses for `src/trip/emailRead.ts`.

**Per-app error classes and app-specific `types.ts`**

Evidence: `MenuError` (`src/menu/types.ts:53`) and `TripError` (`src/trip/types.ts:48`) are one-line classes. Separate classes let each hook catch only its own app's validation failures (`src/menu/useMenu.ts:73`); sharing one would let one app swallow another's error. They can still be passed into the shared persist and hook above as a parameter.

**Per-app action files and the `useX`/`xActions` split**

Evidence: `src/menu/actions.ts:31-` and `src/trip/actions.ts:27-` follow the same pattern (`run(change)` wrappers) but each line names an app-specific data function. The pattern is worth copying; there is nothing to extract.

**`MenuApp.tsx` page switch**

Evidence: `src/menu/MenuApp.tsx:72-186` is one branch per page, each wiring app-specific props. This is the app's own routing and is what the shell refactor above should leave in place.

**Backup file shape per app (`exportJson`)**

Evidence: `exportJson` is `JSON.stringify(data, null, 2)` in `src/menu/transfer.ts:7-9` and `src/trip/transfer.ts:8-10`. A shared one-liner is not worth a file; the shared persist spec takes `serialise` as a parameter instead.
