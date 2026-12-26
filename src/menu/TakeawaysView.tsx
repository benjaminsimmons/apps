import { useState, type FormEvent, type JSX } from 'react'
import { PLACE_KIND_LABELS, mapsLink, searchLink, type FoodPlace } from './takeaways.ts'

export interface TakeawaysViewProps {
  /** Asks Gemini for places near `where`. Null when there is no Gemini key. Rejects with a message to show. */
  find: ((where: string, wanted: string) => Promise<FoodPlace[]>) | null
  /** Asks the browser where this device is, as text for the box. Null when the browser cannot. Rejects with a message to show. */
  locate: (() => Promise<string>) | null
}

export const TAKEAWAY_WHERE_FIRST = 'Write where you are first.'
export const TAKEAWAY_NO_KEY = 'With your own Gemini key in Settings, Gemini can suggest places and say why each one suits you.'
export const TAKEAWAY_CAUTION = 'Gemini can name a place that has closed or moved, or get its details wrong. Check each one on the map before you go or order, and ask the place about allergies yourself.'

export function TakeawaysView(props: TakeawaysViewProps): JSX.Element {
  const [where, setWhere] = useState('')
  const [wanted, setWanted] = useState('')
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(false)
  const [locating, setLocating] = useState(false)
  const [found, setFound] = useState<{ asked: string; places: FoodPlace[] } | null>(null)

  const locate = async () => {
    if (props.locate === null) return
    setLocating(true)
    setError('')
    try {
      setWhere(await props.locate())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLocating(false)
    }
  }

  const ask = async (event: FormEvent) => {
    event.preventDefault()
    if (props.find === null) return
    const asked = where.trim()
    if (asked === '') {
      setError(TAKEAWAY_WHERE_FIRST)
      return
    }
    setAsking(true)
    setError('')
    try {
      const places = await props.find(asked, wanted.trim())
      setFound({ asked, places })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setAsking(false)
    }
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Takeaways nearby</h1>
      <p className="subtitle">Say where you are and what you feel like, then search Google Maps, or have Gemini suggest restaurants and takeaway shops nearby.</p>
      <form onSubmit={(e) => { void ask(e) }}>
        <div className="field">
          <label htmlFor="takeaway-where">Where are you?</label>
          <input id="takeaway-where" type="text" autoComplete="off" aria-describedby="takeaway-where-hint" value={where}
            onChange={(e) => { setWhere(e.target.value); setError('') }} />
          <p id="takeaway-where-hint" className="hint">A suburb, town or street, such as "Newtown, Sydney".</p>
        </div>
        {props.locate !== null && (
          <button type="button" className="secondary" disabled={locating} onClick={() => { void locate() }}>{locating ? 'Finding you…' : 'Use my location'}</button>
        )}
        <div className="field">
          <label htmlFor="takeaway-wanted">What do you feel like?</label>
          <textarea id="takeaway-wanted" rows={2} value={wanted} onChange={(e) => { setWanted(e.target.value); setError('') }} />
        </div>
        {error !== '' && <p role="alert" className="message">{error}</p>}
        {props.find !== null ? (
          <>
            <div className="actions">
              <button type="submit" disabled={asking} aria-describedby="takeaway-gemini-hint">{asking ? 'Asking Gemini…' : 'Ask Gemini'}</button>
            </div>
            <p id="takeaway-gemini-hint" className="hint">Sends where you are, what you feel like and your food preferences to Google.</p>
          </>
        ) : (
          <p className="hint">{TAKEAWAY_NO_KEY}</p>
        )}
        {where.trim() !== '' && (
          <p><a href={searchLink(where, wanted)} target="_blank" rel="noreferrer">Search on Google Maps</a></p>
        )}
      </form>
      {found !== null && (
        <>
          <h2>{'Places near ' + found.asked}</h2>
          <p className="hint">{TAKEAWAY_CAUTION}</p>
          <ol>
            {found.places.map((place) => (
              <li key={place.name}>
                <h3>{place.name}</h3>
                <p>{PLACE_KIND_LABELS[place.kind] + (place.food !== '' ? ' · ' + place.food : '')}</p>
                {place.address !== '' && <p>{place.address}</p>}
                {place.note !== '' && <p>{place.note}</p>}
                <a href={mapsLink(place, found.asked)} target="_blank" rel="noreferrer">{'Look up ' + place.name + ' on Google Maps'}</a>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}
