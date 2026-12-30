import { useState, type JSX } from 'react'
import { SEASON_LABELS, seasonsIn, seasonsLine } from './season.ts'
import { SEASONS, type Meal, type Season } from './types.ts'

export interface MealSeasonsProps {
  meal: Meal
  /** The seasons a version can still be made for (`versionsLeft`). */
  versions: Season[]
  onSeasons: (seasons: Season[]) => void
  /** Makes a copy for that season and opens it. */
  onCopy: (season: Season) => void
}

/** The seasons a meal suits, and a version of it for another season. */
export function MealSeasons({ meal, versions, onSeasons, onCopy }: MealSeasonsProps): JSX.Element {
  const ticked = seasonsIn(meal.seasons)
  const [chosen, setChosen] = useState<Season | null>(null)
  const season = chosen !== null && versions.includes(chosen) ? chosen : versions[0]
  const line = seasonsLine(meal)
  return (
    <details className="list-tools freezer-tools">
      <summary>{'Seasons: ' + (line === '' ? 'all year' : line.toLowerCase())}</summary>
      <fieldset className="seasons">
        <legend>Tick the seasons it suits. None ticked means all year.</legend>
        {SEASONS.map((s) => (
          <div className="check" key={s}>
            <input id={'season-' + s} type="checkbox" checked={ticked.includes(s)} onChange={(e) => onSeasons(e.target.checked ? [...ticked, s] : ticked.filter((t) => t !== s))} />
            <label htmlFor={'season-' + s}>{SEASON_LABELS[s]}</label>
          </div>
        ))}
      </fieldset>
      {versions.length > 0 && <>
        <p className="hint season-hint">Or keep a different version for one season, such as other vegetables in summer. It starts as a copy, and this meal is then left for its other seasons. Save anything you are typing on this page first.</p>
        <div className="field">
          <label htmlFor="season-copy">Season for the new version</label>
          <select id="season-copy" value={season} onChange={(e) => setChosen(SEASONS.find((s) => s === e.target.value) ?? season)}>
            {versions.map((s) => <option key={s} value={s}>{SEASON_LABELS[s]}</option>)}
          </select>
        </div>
        <div className="freezer-buttons">
          <button type="button" className="secondary" onClick={() => onCopy(season)}>Make this version</button>
        </div>
      </>}
    </details>
  )
}
