import { ShareMark } from '../shared/ShareContext.tsx'
import { useState, type FormEvent, type JSX, type ReactNode } from 'react'
import { SuggestMeals } from './SuggestMeals.tsx'
import { MealSelect } from './MealSelect.tsx'
import { MEAL_SHOWS, MEAL_SHOW_LABELS, isActive, showMeals, type MealShow } from './active.ts'
import { seasonsLine, suits } from './season.ts'
import { slotsLine } from './slots.ts'
import type { Meal, Season } from './types.ts'
import type { SuggestedMeal } from './suggest.ts'

export interface MealsViewProps {
  /** Already in order (`liveMeals`), active and inactive alike. */
  meals: Meal[]
  /** True when the meal was added (the page then opens it). */
  onAdd: (name: string) => boolean
  /** Asks Gemini for meals; null when there is no Gemini key. */
  suggest: ((text: string) => Promise<SuggestedMeal[]>) | null
  /** True when the suggested meal was added. */
  onAddSuggested: (meal: SuggestedMeal) => boolean
  /** The season now; no season tick box when not given. */
  season?: Season
  /** The part for bringing in a recipe from a web page. */
  recipeImport?: ReactNode
  /** The food preferences a meal clashes with (`clashes` in `./prefs.ts`); none are shown when not given. */
  clashes?: (meal: Meal) => string[]
  /** Marks a meal as a favourite (true) or not; no star buttons when not given. */
  onFavourite?: (mealId: string, on: boolean) => void
  /** Deletes the ticked meals; true when it worked. No "Select meals" button unless this and `onSetActive` are given. */
  onDeleteMeals?: (ids: string[]) => boolean
  /** Makes the ticked meals active (true) or inactive (false); true when it worked. */
  onSetActive?: (ids: string[], active: boolean) => boolean
}

export function MealsView(props: MealsViewProps): JSX.Element {
  const [name, setName] = useState('')
  const [onlySeason, setOnlySeason] = useState(false)
  const [onlyFavourites, setOnlyFavourites] = useState(false)
  const [chosenShow, setChosenShow] = useState<MealShow>('active')
  const [selecting, setSelecting] = useState(false)
  const hasFavourites = props.meals.some((m) => m.favourite === true)
  const hasInactive = props.meals.some((m) => !isActive(m))
  const show: MealShow = hasInactive ? chosenShow : 'active'
  const byFavourite = hasFavourites && onlyFavourites ? props.meals.filter((m) => m.favourite === true) : props.meals
  const season = props.meals.some((m) => seasonsLine(m) !== '') ? props.season : undefined
  const shown = showMeals(byFavourite, show).filter((m) => season === undefined || !onlySeason || suits(m, season))
  const onFavourite = props.onFavourite
  const onDeleteMeals = props.onDeleteMeals
  const onSetActive = props.onSetActive
  const canSelect = onDeleteMeals !== undefined && onSetActive !== undefined
  const submit = (event: FormEvent) => { event.preventDefault(); if (props.onAdd(name)) setName('') }
  const clashText = (m: Meal): string => { const list = props.clashes === undefined ? [] : props.clashes(m); return list.length === 0 ? '' : 'Clashes with: ' + list.join(', ') }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Meals</h1>
      <p className="subtitle">Your meals, each with what it needs. Pick the week's from them under Pick meals.</p>
      <form className="add-meal" onSubmit={submit}>
        <div className="field grow">
          <label htmlFor="new-meal">New meal</label>
          <input id="new-meal" type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button type="submit">Add meal</button>
      </form>
      <SuggestMeals suggest={props.suggest} onAdd={props.onAddSuggested} about={(m) => [m.slots === undefined ? '' : 'Good for ' + slotsLine(m).toLowerCase(), seasonsLine(m)].filter((l) => l !== '').join('. ')} />
      {props.recipeImport}
      {props.meals.length === 0 ? <p className="empty">No meals yet. Add your first one above.</p> : (
        <>
          {hasInactive && (
            <div className="field">
              <label htmlFor="meal-show">Show</label>
              <select id="meal-show" value={show} onChange={(e) => setChosenShow(MEAL_SHOWS.find((s) => s === e.target.value) ?? 'active')}>
                {MEAL_SHOWS.map((s) => <option key={s} value={s}>{MEAL_SHOW_LABELS[s]}</option>)}
              </select>
            </div>
          )}
          {hasFavourites && (
            <div className="check">
              <input id="only-favourites" type="checkbox" checked={onlyFavourites} onChange={(e) => setOnlyFavourites(e.target.checked)} />
              <label htmlFor="only-favourites">Only favourites</label>
            </div>
          )}
          {season !== undefined && (
            <div className="check">
              <input id="only-season" type="checkbox" checked={onlySeason} onChange={(e) => setOnlySeason(e.target.checked)} />
              <label htmlFor="only-season">{'Only meals for ' + season}</label>
            </div>
          )}
          {canSelect && !selecting && (
            <div className="choices">
              <button type="button" className="secondary" onClick={() => setSelecting(true)}>Select meals</button>
            </div>
          )}
          {selecting && onDeleteMeals !== undefined && onSetActive !== undefined ? (
            <MealSelect meals={shown} onDelete={onDeleteMeals} onSetActive={onSetActive} onDone={() => setSelecting(false)} />
          ) : shown.length === 0 ? (
            <p className="empty">No meals here. Change what the list shows above.</p>
          ) : (
            <ul className="meal-list">
              {shown.map((m) => (
                <li key={m.id}>
                  <a href={'#/menu/meal/' + encodeURIComponent(m.id)}>
                    <span className="name">{m.name}</span><ShareMark id={m.id} />
                    {!isActive(m) && <span className="hint">Inactive</span>}
                    {slotsLine(m) !== 'Dinner' && <span className="hint">{slotsLine(m)}</span>}
                    {seasonsLine(m) !== '' && <span className="hint">{seasonsLine(m)}</span>}
                    <span className="count">{m.ingredients.length === 1 ? '1 ingredient' : m.ingredients.length + ' ingredients'}</span>
                    {clashText(m) !== '' && <span className="clash">{clashText(m)}</span>}
                  </a>
                  {onFavourite !== undefined && (
                    <button type="button" className="fav" aria-pressed={m.favourite === true} aria-label={'Favourite: ' + m.name}
                      onClick={() => onFavourite(m.id, m.favourite !== true)}>{m.favourite === true ? '★' : '☆'}</button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
