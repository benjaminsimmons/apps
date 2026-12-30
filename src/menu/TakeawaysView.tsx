import { useState, type FormEvent, type JSX } from 'react'
import { searchUrl } from '../shared/geminiSources.ts'
import { PLACE_KIND_LABELS, mapsLink, searchLink, type TakeawayFind } from './takeaways.ts'

export interface TakeawaysViewProps {
  /** Asks Gemini, with Google Search, for places near `where`. Null when there is no Gemini key. Rejects with a message to show. */
  find: ((where: string, wanted: string) => Promise<TakeawayFind>) | null
  /** Asks the browser where this device is, as text for the box. Null when the browser cannot. Rejects with a message to show. */
  locate: (() => Promise<string>) | null
}

export const TAKEAWAY_WHERE_FIRST = 'Write where you are first.'
export const TAKEAWAY_MAPS_HINT = 'Write where you are, and a button to search Google Maps shows here.'
export const TAKEAWAY_NO_KEY = 'With your own Gemini key in Settings, Gemini can look up places on Google and say why each one suits you, but most free keys do not include live Google search.'
export const TAKEAWAY_CAUTION = "Google can be out of date, and Gemini can get a place's details wrong. Check each one on the map before you go or order, and ask the place about allergies yourself."
export const TAKEAWAY_SOURCES = 'Gemini found these places with Google Search. These are the pages it used.'
export const TAKEAWAY_UNCHECKED = 'Gemini did not search Google this time, so these places come from its memory and may not be real. Check each one on Google Maps.'

export function TakeawaysView(props: TakeawaysViewProps): JSX.Element {
  const [where, setWhere] = useState('')
  const [wanted, setWanted] = useState('')
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(false)
  const [locating, setLocating] = useState(false)
  const [found, setFound] = useState<(TakeawayFind & { asked: string }) | null>(null)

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
      setFound({ ...(await props.find(asked, wanted.trim())), asked })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setAsking(false)
    }
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Takeaways nearby</h1>
      <p className="subtitle">Say where you are and what you feel like, then search Google Maps, or have Gemini look up restaurants and takeaway shops nearby on Google.</p>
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
        {where.trim() === '' ? <p className="hint">{TAKEAWAY_MAPS_HINT}</p> : (
          <p><a className="button" href={searchLink(where, wanted)} target="_blank" rel="noreferrer">Search on Google Maps</a></p>
        )}
        {error !== '' && <p role="alert" className="message">{error}</p>}
        {props.find !== null ? (
          <>
            <div className="actions">
              <button type="submit" className="secondary" disabled={asking} aria-describedby="takeaway-gemini-hint">{asking ? 'Asking Gemini…' : 'Ask Gemini'}</button>
            </div>
            <p id="takeaway-gemini-hint" className="hint">Sends where you are, what you feel like and your food preferences to Google. Most free Gemini keys do not include live Google search; Google Maps needs no key.</p>
          </>
        ) : (
          <p className="hint">{TAKEAWAY_NO_KEY}</p>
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
          <h2>Google sources</h2>
          {found.sources.length === 0 && found.searches.length === 0 ? (
            <p className="hint">{TAKEAWAY_UNCHECKED}</p>
          ) : (
            <>
              <p className="hint">{TAKEAWAY_SOURCES}</p>
              {found.sources.length > 0 && (
                <ul aria-label="Pages Gemini used">
                  {found.sources.map((source) => (
                    <li key={source.uri}><a href={source.uri} target="_blank" rel="noreferrer">{source.title}</a></li>
                  ))}
                </ul>
              )}
              {found.searches.length > 0 && (
                <>
                  <p>What Gemini searched Google for:</p>
                  <ul aria-label="Searches Gemini made">
                    {found.searches.map((query) => (
                      <li key={query}><a href={searchUrl(query)} target="_blank" rel="noreferrer">{query}</a></li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}
