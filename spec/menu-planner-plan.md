# Menu planner: build plan and changes to existing cards

Applied: the queue lines and every change below are now in `spec/queue.txt`, `App.md`, `tests/App.test.tsx`,
`home-Launcher.md`, `tests/home-Launcher.test.tsx`, `styles.md`, `tests/styles.test.ts` and `spec/design/DESIGN.md`
(after the merge of the Drive sign-in work). This file stays as the record of what changed and why.

For #258 (Menu planner app). This branch (`menu-planner-spec`) adds only new files: 30 cards
`spec/cards/menu-*.md`, their unit tests `tests/menu-*.test.ts(x)`, the shared test data
`tests/menu-fixtures.ts`, and the browser tests `e2e/menu.spec.ts`. No existing file was changed, because
the Google Drive sign-in build (branch `google-drive-sign-in`) is changing `App.md`, the Trip cards and
`spec/queue.txt` at the same time. The changes to existing cards are written out below, ready to paste
once that build has merged.

## Build order: lines for `spec/queue.txt`

Add these after `trip-TripApp.md` and before `edition.md` (dependencies first; every card depends only on
cards above it, `src/shared/`, `src/planner/dates.ts` or `src/trip/views.ts`):

```
menu-types.md
menu-match.md
menu-meals.md
menu-order.md
menu-week.md
menu-shopping.md
menu-phrase.md
menu-speech.md
menu-speechAi.md
menu-transfer.md
menu-persist.md
menu-useMenu.md
menu-actions.md
menu-views.md
menu-MenuTopBar.md
menu-MenuNav.md
menu-IngredientForm.md
menu-MealTools.md
menu-MealEditor.md
menu-MealsView.md
menu-PickView.md
menu-WeekView.md
menu-ShoppingView.md
menu-SpeakDates.md
menu-DatesView.md
menu-MenuTransferView.md
menu-MenuSettingsView.md
menu-MenuGuideView.md
menu-MenuHowItWorksView.md
menu-MenuApp.md
```

Then, once the changes below are pasted into the existing cards, rebuild these three, in this order
(`App.md` is already last in the queue on the sign-in branch, so it only needs to stay after the others):

```
styles.md
home-Launcher.md
App.md
```

## Changes to `spec/cards/App.md`

Written against the version on `google-drive-sign-in` (with `EDITION`, `driveSignIn.ts` and `nav`).
If that branch has changed again before these are applied, apply the same idea to its newest text: the
Menu planner is a third app handled exactly like the Trip planner.

**Depends on**: add `src/menu/MenuApp.tsx` straight after `src/trip/TripApp.tsx`.

**Purpose**: unchanged.

**pages** rule, replace with:

```
- **pages**: route app `planner` shows `PlannerApp`; `trip` shows `TripApp`; `menu` shows `MenuApp`; `privacy` shows `PrivacyPage`; anything else shows `Launcher`.
```

**New rule**, straight after **trip-props**:

```
- **menu-props**: `MenuApp` gets the same `store`, `route`, `canUseFolder`, `onUseBrowser`, `onUseFolder`, `onUseDrive`, `geminiKey`, `onGeminiKey`, `go` and `fetchFn` as `TripApp`, and nothing else (it makes its own listener). It keeps its own file, `menu.json`, in the chosen storage, so it shares the storage choice and the Gemini key with the other apps but never their data.
```

**title** rule, replace with:

```
- **title**: an effect sets `document.title` to `Planner` for the Planner, `Trip planner` for the Trip planner, `Menu planner` for the Menu planner, `Privacy` for the privacy page, and `Apps` otherwise. In the test version (`EDITION.test`) the title starts with `EDITION.label + ' - '`, for example `Test version - Planner`.
```

**drive-shown** rule, replace with:

```
- **drive-shown**: `PlannerApp`, `TripApp` and `MenuApp` get `onUseDrive`, so each Settings page shows `Use Google Drive`.
```

**imports** rule: add this line straight after the `TripApp` line:

```
  `import { MenuApp } from './menu/MenuApp.tsx'`,
```

**Shape**, the title effect, replace the `const name = …` line with:

```tsx
    const name = route.app === 'planner' ? 'Planner' : route.app === 'trip' ? 'Trip planner' : route.app === 'menu' ? 'Menu planner' : route.app === 'privacy' ? 'Privacy' : 'Apps'
```

**Shape**, the page choice, add after the `trip` line:

```tsx
  else if (route.app === 'menu') page = <MenuApp store={store} route={route} ... />
```

### Additions to `tests/App.test.tsx`

In `it('pages')`, after the Trip guide lines:

```tsx
    await goTo('#/menu/guide')
    expect(screen.getByRole('heading', { level: 1, name: 'Menu planner user guide' })).toBeTruthy()
```

New test straight after `it('trip-props')`:

```tsx
  it('menu-props', async () => {
    window.localStorage.setItem('apps:trip.json', JSON.stringify({ version: 1, trips: [], bookings: [], todos: [] }))
    render(<App />)
    await goTo('#/menu/meals')
    await waitFor(() => expect(screen.getByLabelText('New meal')).toBeTruthy())
    await userEvent.type(screen.getByLabelText('New meal'), 'Pumpkin soup')
    await userEvent.click(screen.getByRole('button', { name: 'Add meal' }))
    await waitFor(() => expect(window.localStorage.getItem('apps:menu.json') ?? '').toContain('Pumpkin soup'))
    expect(window.localStorage.getItem('apps:trip.json') ?? '').not.toContain('Pumpkin soup')
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/menu\/meal\//))
    await goTo('#/menu/settings')
    await waitFor(() => expect(screen.getByText('This browser', { selector: 'strong' })).toBeTruthy())
    expect(screen.getByRole('button', { name: 'Use Google Drive' })).toBeTruthy()
  })
```

In `it('title')`, at the end:

```tsx
    await goTo('#/menu')
    expect(document.title).toBe('Menu planner')
```

## Changes to `spec/cards/home-Launcher.md`

**Purpose**, replace `the list of apps (Planner for now)` with `the list of apps`.

**apps** rule, replace with:

```
- **apps**: `APPS` is three apps, in this order: name `Planner`, description `To-do lists, My Day, reminders and repeating tasks. Simple enough for everyday jobs; switch on extras for bigger plans.`, href `'#/planner/my-day'`; name `Trip planner`, description `Every booking for a trip in one place, day by day, with a countdown to when you go and a list of what is still to book.`, href `'#/trip'`; and name `Menu planner`, description `Your meals and what each one needs, a shopping list sorted by shop and aisle, and a week put in order so food is eaten before its best-before date.`, href `'#/menu'`.
```

### Changes to `tests/home-Launcher.test.tsx`

In `it('apps')`, add a third object to the `toEqual` array:

```tsx
    }, {
      name: 'Menu planner',
      description: 'Your meals and what each one needs, a shopping list sorted by shop and aisle, and a week put in order so food is eaten before its best-before date.',
      href: '#/menu',
```

In `it('cards')`, change `toHaveLength(2)` to `toHaveLength(3)`.

## Changes to `spec/cards/styles.md`

**New rule**, straight after **trip**:

```
- **menu**: the Menu planner's classes, exactly as written out at the end of the Shape (lists of ingredients, meals, picks, the week, shopping and dates sit on the same white panel with a line between rows as the bookings; a day whose food is past its best-before date is tinted amber; the Earlier and Later buttons are at least 44 pixels tall): `.ingredient-form`, `.ingredient-form .field`, `.ingredients`, `.ingredients li`, `.ingredients .name`, `.facts`, `.add-meal`, `.add-meal .field`, `.add-meal .grow`, `.meal-list`, `.meal-list li`, `.meal-list a`, `.meal-list .count`, `.pick-list`, `.pick-list li`, `.pick-list label`, `.picked-count`, `.week-plan`, `.plan-day`, `.plan-day.late`, `.day-label`, `.meal-name`, `.use-by`, `.late-note`, `.moves`, `.moves button`, `.shop`, `.shopping-items`, `.shopping-items li`, `.shopping-items .name`, `.amount`, `.for`, `.speak`, `.speak .field`, `.speak textarea`, `.hint`, `.left-over`, `.unmatched`, `.unmatched ul`, `.unmatched li`, `.unmatched label`, `.date-items`, `.date-items li`, `.date-items label`, `.date-items input`.
```

**Shape**: add these lines inside `@layer components`, after `.confirm p { … }` and before the closing `}`:

```css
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
    @apply min-w-0 flex-1 font-semibold break-words;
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
    @apply border-t border-gray-200 first:border-t-0 dark:border-gray-800;
  }
  .meal-list a {
    @apply flex min-h-11 items-center gap-3 px-3 text-gray-900 no-underline hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800;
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
```

The week list is `.week-plan`, not `.plan`, because `.plan` is already the Planner's list
(**lists-in-pages**), and a shared name would let one app's styling change the other.

### Addition to `tests/styles.test.ts`

New test straight after `it('trip')`:

```ts
  it('menu', async () => {
    const css = await built()
    for (const s of ['.ingredient-form', '.ingredient-form .field', '.ingredients', '.ingredients li', '.ingredients .name', '.facts',
      '.add-meal', '.add-meal .field', '.add-meal .grow', '.meal-list', '.meal-list li', '.meal-list a', '.meal-list .count',
      '.pick-list', '.pick-list li', '.pick-list label', '.picked-count', '.week-plan', '.plan-day', '.plan-day.late', '.day-label',
      '.meal-name', '.use-by', '.late-note', '.moves', '.moves button', '.shop', '.shopping-items', '.shopping-items li',
      '.shopping-items .name', '.amount', '.for', '.speak', '.speak .field', '.speak textarea', '.hint', '.left-over', '.unmatched',
      '.unmatched ul', '.unmatched li', '.unmatched label', '.date-items', '.date-items li', '.date-items label', '.date-items input']) {
      expect(css, s).toContain(s + ' {')
    }
    expect(block(css, '.plan-day')).toMatch(/display: grid/)
    expect(block(css, '.plan-day.late')).toMatch(/--color-amber-50/)
    expect(block(css, '.moves button')).toMatch(/min-height/)
    expect(block(css, '.meal-name')).toMatch(/overflow-wrap: break-word/)
    expect(block(css, '.week-plan')).toMatch(/border-radius/)
  })
```

## Addition to `spec/design/DESIGN.md`

New section straight after "Layout: Trip planner":

```markdown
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
```

## Router

No change. `parseHash` already reads `#/menu`, `#/menu/<view>` and `#/menu/meal/<id>` into
`{ app: 'menu', view, id }`, the same way it reads the Trip planner's addresses.

## Decisions made where #258 (Menu planner app) left it open

Each one is what the cards say now; a comment against the line changes it.

- **Aisle groups**: eight, in walking order: Fruit and veg, Bakery, Meat, Fish, Dairy and eggs, Pantry, Frozen, Other.
  Reason: frozen last so it stays cold, and a fixed list keeps every shop grouped the same way.
- **Shops**: typed freely, with the shops already used offered as suggestions; grouped ignoring capitals; a blank shop is listed as "Any shop", last.
  Reason: ALDI and Coles are examples, not a fixed list, and a fixed list would need a settings page.
- **One week at a time**: a single current week, replaced by "Start a new week", with no history of past weeks.
  Reason: the description only needs this week; history doubles the data model for no stated use.
- **Picking**: tick up to seven meals; an eighth gives a message rather than greyed-out boxes.
  Reason: greyed-out boxes give no reason, and the message says what to do.
- **Order**: each meal takes its earliest best-before date; meals go earliest first, meals with the same date stay together, and meals with no dates go last.
  Reason: this is what "soonest best-before eaten first" means, and keeping ties together keeps meat and salad meals side by side.
- **Recording dates re-sorts the week** unless it was ordered by hand; "Sort by best-before dates" goes back to the automatic order.
  Reason: a hand-made order should never be undone silently.
- **Changing the order by hand**: Earlier and Later buttons, not dragging.
  Reason: buttons work on a phone, with a keyboard and with a screen reader; dragging needs extra code and fails all three.
- **Late warning**: a day is marked when its meal's earliest date is before that day.
  Reason: it tells you when seven days is longer than the food lasts, which reordering alone cannot fix.
- **Matching spoken foods**: the same food name first, then the most words in common (ignoring plurals and words like "pack" and "fresh"); a tie or no match asks you to choose.
  Reason: guessing between two foods would save a wrong date without saying so.
- **Dates the code reads**: today, tomorrow, a day of the week, 1st Jan, 1 January, Jan 1st, 2/1 and 2/1/27; a date with no year that would be more than a week ago is taken as next year. Numbers said as words ("first of January" is fine, "the twenty-first" is not) are left to Gemini.
  Reason: these cover what speech recognition writes out; number words vary too much for simple code.
- **Listening language**: Australian English (`en-AU`).
  Reason: ALDI and Coles and day-first dates point to Australia, and it changes how dates are written out.
- **Gemini**: only when you press "Ask Gemini to read it", only for words the code could not read, sending only those words, today's date and this week's food names.
  Reason: the description makes Gemini optional; asking first keeps every other read free and offline.
- **Shopping amounts**: the same food from two meals is one line with both amounts ("600 g + 400 g"), not added up.
  Reason: amounts are free text ("1 head", "2 tins"), so adding them would need units the app does not have.
- **Ticking items off while shopping**: not included.
  Reason: not in the description; the copied list can be ticked in a notes app.
- **Backup**: one file with every meal and the week, restored the same way as the Trip planner's; no import format for meals written by Claude.
  Reason: the Trip planner's import format earned its place with email confirmations; meals have no such source yet.
- **Date helpers left where they are**: the cards use `dayLabel` from `src/trip/views.ts` and the date helpers from `src/planner/dates.ts` without moving them to `src/shared/`.
  Reason: moving them means editing existing cards while another build is changing them.

## Needs your call

- **Aisle groups**: keep the eight above (default), or name your own list and order.
- **Past weeks**: one week at a time (default), or keep earlier weeks to look back on.
- **Moving the date helpers to `src/shared/`** after the sign-in build merges: leave them in the Planner and Trip folders (default, nothing to do now), or tidy them into shared as a later backlog item.
