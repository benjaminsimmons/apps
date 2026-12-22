# menu MealsPage.tsx

**File:** `src/menu/MealsPage.tsx`
**Tests:** `tests/menu-MealsPage.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/gemini.ts`, `src/menu/types.ts`, `src/menu/actions.ts`, `src/menu/prefs.ts`, `src/menu/suggest.ts`, `src/menu/views.ts`, `src/menu/MealsView.tsx`

## Purpose
Menu planner's list of meals: it joins `MealsView` to the data, the actions and Gemini's ideas.

## Interface
```ts
export interface MealsPageProps {
  data: MenuData
  actions: MenuActions
  geminiKey: string
  fetchFn: FetchLike
  /** Called with the new meal's id after one is added by hand. */
  onMade: (id: string) => void
}

export function MealsPage(props: MealsPageProps): JSX.Element
```

## Rules
- **add**: adding a meal calls `actions.addMeal`; when it gives an id, `onMade` is called with it.
- **suggest**: `suggest`: with no Gemini key it is null; otherwise it asks Gemini and throws `new Error(SUGGEST_NOTHING)` when the answer holds nothing usable. No `try`/`catch`: other errors pass through, and the view shows them. Adding a suggested meal stays on this page.
- **clashes**: each meal is marked with `clashes(meal, currentPrefs(data))`.
- **favourites**: the meals are `favouritesFirst(liveMeals(data))`, and `onFavourite` calls `actions.setFavourite(id, on)` ("Menu planner: favourite meals").

## Out of scope
The wording and the boxes, which are in `MealsView.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { liveMeals } from './views.ts'
=======
import { favouritesFirst, liveMeals } from './views.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
    <MealsView meals={liveMeals(data)} suggest={suggest} clashes={(meal) => clashes(meal, prefs)}
=======
    <MealsView meals={favouritesFirst(liveMeals(data))} suggest={suggest} clashes={(meal) => clashes(meal, prefs)}
      onFavourite={(id, on) => { actions.setFavourite(id, on) }}
>>>>>>> REPLACE
```
