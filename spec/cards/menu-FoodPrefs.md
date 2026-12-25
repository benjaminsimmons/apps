# menu FoodPrefs.tsx

**File:** `src/menu/FoodPrefs.tsx`
**Tests:** `tests/menu-FoodPrefs.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/prefs.ts`

## Purpose
The "Food preferences" section of Menu planner's settings: foods the household doesn't eat, allergies, and how
involved recipes may be. Gemini is told them when it suggests meals or writes a recipe, and meals that clash
with them are marked. Part of "Menu planner: food preferences, allergies and recipe level, passed to Gemini".

## Interface
```ts
import type { JSX } from 'react'
import type { PrefsInput } from './prefs.ts'

export interface FoodPrefsProps {
  /** The saved preferences (`currentPrefs(data)`). */
  prefs: PrefsInput
  /** True when they were saved. */
  onSave: (input: PrefsInput) => boolean
}

export function FoodPrefs(props: FoodPrefsProps): JSX.Element
```

## Rules
- **section**: a `<section className="food-prefs" aria-labelledby="prefs-title">` starting with `<h2 id="prefs-title">Food preferences</h2>` and the `<p>` in the Shape.
- **fields**: a `<form>` holding, in order, a text box `Foods we don't eat` (id `prefs-avoid`), a text box `Allergies` (id `prefs-allergies`), a `<textarea id="prefs-likes" rows={3}>` labelled `Preferences`, starting from `props.prefs.likes ?? ''`, described by `<p id="prefs-likes-hint" className="hint">` reading `In your own words, for example: low carb or keto; we like beef, chicken, tuna and salmon; one protein and 3 veg.`,
  each starting from the saved list joined with `', '`, and a `<select id="prefs-level">` labelled `Recipe level` with one `<option>` per `RECIPE_LEVELS` entry,
  its value the level and its text from `RECIPE_LEVEL_LABELS`, starting at the saved level; then `<button type="submit">Save preferences</button>`.
- **save**: submitting calls `preventDefault()` and `onSave({ avoid: splitList(avoid), allergies: splitList(allergies), level, likes: likes.trim() })`, with `splitList` from `./prefs.ts`.
  When that returns true, `<p className="note" aria-live="polite">Preferences saved.</p>` shows at the end of the form; changing any field hides it again.

## Shape
The whole file, exactly:
```tsx
import { useState, type FormEvent, type JSX } from 'react'
import { RECIPE_LEVELS, RECIPE_LEVEL_LABELS, type RecipeLevel } from './types.ts'
import { splitList, type PrefsInput } from './prefs.ts'

export interface FoodPrefsProps {
  /** The saved preferences (`currentPrefs(data)`). */
  prefs: PrefsInput
  /** True when they were saved. */
  onSave: (input: PrefsInput) => boolean
}

export function FoodPrefs(props: FoodPrefsProps): JSX.Element {
  const [avoid, setAvoid] = useState(props.prefs.avoid.join(', '))
  const [allergies, setAllergies] = useState(props.prefs.allergies.join(', '))
  const [level, setLevel] = useState<RecipeLevel>(props.prefs.level)
  const [likes, setLikes] = useState(props.prefs.likes ?? '')
  const [saved, setSaved] = useState(false)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    setSaved(props.onSave({ avoid: splitList(avoid), allergies: splitList(allergies), level, likes: likes.trim() }))
  }
  return (
    <section className="food-prefs" aria-labelledby="prefs-title">
      <h2 id="prefs-title">Food preferences</h2>
      <p>Gemini is told these when it suggests meals or writes a recipe, and meals that clash with them are marked. Put a comma between each food or allergy.</p>
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="prefs-avoid">Foods we don't eat</label>
          <input id="prefs-avoid" type="text" autoComplete="off" value={avoid} onChange={(e) => { setAvoid(e.target.value); setSaved(false) }} />
        </div>
        <div className="field">
          <label htmlFor="prefs-allergies">Allergies</label>
          <input id="prefs-allergies" type="text" autoComplete="off" value={allergies} onChange={(e) => { setAllergies(e.target.value); setSaved(false) }} />
        </div>
        <div className="field">
          <label htmlFor="prefs-likes">Preferences</label>
          <textarea id="prefs-likes" rows={3} aria-describedby="prefs-likes-hint" value={likes} onChange={(e) => { setLikes(e.target.value); setSaved(false) }} />
          <p id="prefs-likes-hint" className="hint">In your own words, for example: low carb or keto; we like beef, chicken, tuna and salmon; one protein and 3 veg.</p>
        </div>
        <div className="field">
          <label htmlFor="prefs-level">Recipe level</label>
          <select id="prefs-level" value={level} onChange={(e) => { setLevel(e.target.value as RecipeLevel); setSaved(false) }}>
            {RECIPE_LEVELS.map((l) => <option key={l} value={l}>{RECIPE_LEVEL_LABELS[l]}</option>)}
          </select>
        </div>
        <button type="submit">Save preferences</button>
        {saved && <p className="note" aria-live="polite">Preferences saved.</p>}
      </form>
    </section>
  )
}
```

## Out of scope
Where the preferences are saved (`setPrefs` in `./prefs.ts`, through the page's action), the clash check (`clashes` in `./prefs.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  const [level, setLevel] = useState<RecipeLevel>(props.prefs.level)
  const [saved, setSaved] = useState(false)
=======
  const [level, setLevel] = useState<RecipeLevel>(props.prefs.level)
  const [likes, setLikes] = useState(props.prefs.likes ?? '')
  const [saved, setSaved] = useState(false)
>>>>>>> REPLACE
<<<<<<< SEARCH
    setSaved(props.onSave({ avoid: splitList(avoid), allergies: splitList(allergies), level }))
=======
    setSaved(props.onSave({ avoid: splitList(avoid), allergies: splitList(allergies), level, likes: likes.trim() }))
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p>Gemini is told these when it suggests meals or writes a recipe, and meals that clash with them are marked. Put a comma between each one.</p>
=======
      <p>Gemini is told these when it suggests meals or writes a recipe, and meals that clash with them are marked. Put a comma between each food or allergy.</p>
>>>>>>> REPLACE
<<<<<<< SEARCH
          <input id="prefs-allergies" type="text" autoComplete="off" value={allergies} onChange={(e) => { setAllergies(e.target.value); setSaved(false) }} />
        </div>
=======
          <input id="prefs-allergies" type="text" autoComplete="off" value={allergies} onChange={(e) => { setAllergies(e.target.value); setSaved(false) }} />
        </div>
        <div className="field">
          <label htmlFor="prefs-likes">Preferences</label>
          <textarea id="prefs-likes" rows={3} aria-describedby="prefs-likes-hint" value={likes} onChange={(e) => { setLikes(e.target.value); setSaved(false) }} />
          <p id="prefs-likes-hint" className="hint">In your own words, for example: low carb or keto; we like beef, chicken, tuna and salmon; one protein and 3 veg.</p>
        </div>
>>>>>>> REPLACE
```
