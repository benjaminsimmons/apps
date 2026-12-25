# menu MealsPage.tsx

**File:** `src/menu/MealsPage.tsx`
**Tests:** `tests/menu-MealsPage.test.tsx`, `tests/menu-MealsPage-select.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/gemini.ts`, `src/menu/types.ts`, `src/menu/actions.ts`, `src/menu/prefs.ts`, `src/menu/suggest.ts`, `src/menu/views.ts`, `src/menu/MealsView.tsx`

## Purpose
Menu planner's list of meals: it joins `MealsView` to the data, the actions and Gemini's ideas.

## Interface
```ts
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { MenuData } from './types.ts'
import type { MenuActions } from './actions.ts'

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
- **suggest**: `suggest`: with no Gemini key it is null; otherwise it asks Gemini with `askGemini(props.fetchFn, geminiKey, suggestPrompt(text, data))` and throws `new Error(SUGGEST_NOTHING)` when `parseSuggestReply` finds nothing usable. No `try`/`catch`: other errors pass through, and the view shows them. Adding a suggested meal calls `actions.addSuggestedMeal` and stays on this page.
- **clashes**: each meal is marked with `clashes(meal, currentPrefs(data))`.
- **favourites**: the meals are `favouritesFirst(liveMeals(data))`, active and inactive alike, and `onFavourite` calls `actions.setFavourite(id, on)` ("Menu planner: favourite meals").
- **select**: `onDeleteMeals` is `(ids) => actions.deleteMeals(ids)` and `onSetActive` is `(ids, active) => actions.setActive(ids, active)`, each giving back what the action gives ("Menu planner: bulk delete and deactivate meals").

## Shape
```tsx
<MealsView meals={favouritesFirst(liveMeals(data))} suggest={suggest} clashes={(meal) => clashes(meal, prefs)}
  onFavourite={(id, on) => { actions.setFavourite(id, on) }}
  onDeleteMeals={(ids) => actions.deleteMeals(ids)}
  onSetActive={(ids, active) => actions.setActive(ids, active)}
  onAdd={(name) => {
    const id = actions.addMeal(name)
    if (id !== null) props.onMade(id)
    return id !== null
  }}
  onAddSuggested={(meal) => {
    actions.addSuggestedMeal(meal)
    return true
  }} />
```
Imports: `import type { JSX } from 'react'`, `import type { FetchLike } from '../shared/driveStore.ts'`, `import { askGemini } from '../shared/gemini.ts'`, `import type { MenuData } from './types.ts'`, `import type { MenuActions } from './actions.ts'`, `import { clashes, currentPrefs } from './prefs.ts'`, `import { SUGGEST_NOTHING, parseSuggestReply, suggestPrompt, type SuggestedMeal } from './suggest.ts'`, `import { favouritesFirst, liveMeals } from './views.ts'`, `import { MealsView } from './MealsView.tsx'`.

## Out of scope
The wording and the boxes, which are in `MealsView.tsx` and `MealSelect.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
      onFavourite={(id, on) => { actions.setFavourite(id, on) }}
      onAdd={(name) => {
=======
      onFavourite={(id, on) => { actions.setFavourite(id, on) }}
      onDeleteMeals={(ids) => actions.deleteMeals(ids)}
      onSetActive={(ids, active) => actions.setActive(ids, active)}
      onAdd={(name) => {
>>>>>>> REPLACE
```
