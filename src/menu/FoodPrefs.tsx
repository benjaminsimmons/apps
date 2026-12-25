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
