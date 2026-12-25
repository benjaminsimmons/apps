# menu TakeawaysView.tsx

**File:** `src/menu/TakeawaysView.tsx`
**Tests:** `tests/menu-TakeawaysView.test.tsx`
**Depends on:** `src/menu/takeaways.ts`

## Purpose
The Takeaways nearby page ("Menu planner: ask Gemini for takeaways nearby"): say where you are (typed, or filled
in by the browser), and what you feel like. Then search Google Maps, which needs no key, or have Gemini suggest
restaurants and takeaway shops, each with a link to look it up on the map.

## Interface
```ts
import type { JSX } from 'react'
import type { FoodPlace } from './takeaways.ts'

export interface TakeawaysViewProps {
  /** Asks Gemini for places near `where`. Null when there is no Gemini key. Rejects with a message to show. */
  find: ((where: string, wanted: string) => Promise<FoodPlace[]>) | null
  /** Asks the browser where this device is, as text for the box. Null when the browser cannot. Rejects with a message to show. */
  locate: (() => Promise<string>) | null
}

export const TAKEAWAY_WHERE_FIRST = 'Write where you are first.'
export const TAKEAWAY_NO_KEY = 'With your own Gemini key in Settings, Gemini can suggest places and say why each one suits you.'
export const TAKEAWAY_CAUTION = 'Gemini can name a place that has closed or moved, or get its details wrong. Check each one on the map before you go or order, and ask the place about allergies yourself.'

export function TakeawaysView(props: TakeawaysViewProps): JSX.Element
```

## Rules
- **heading**: `<section aria-labelledby="view-title">`, `<h1 id="view-title">` reading `Takeaways nearby`, then `<p className="subtitle">` reading `Say where you are and what you feel like, then search Google Maps, or have Gemini suggest restaurants and takeaway shops nearby.`
- **where-box**: a `<form>`, then a `<div className="field">` with `<label htmlFor="takeaway-where">` reading `Where are you?`, `<input id="takeaway-where" type="text" autoComplete="off" aria-describedby="takeaway-where-hint">` and `<p id="takeaway-where-hint" className="hint">` reading `A suburb, town or street, such as "Newtown, Sydney".` No `required` attribute.
- **locate**: when `locate` is not null, after that field, `<button type="button" className="secondary">` reading `Use my location`, or `Finding you…` and disabled while it waits. Its answer replaces the text in the box; a rejection shows the error's message as the alert. When `locate` is null there is no such button.
- **wanted-box**: then a `<div className="field">` with `<label htmlFor="takeaway-wanted">` reading `What do you feel like?` and `<textarea id="takeaway-wanted" rows={2}>`.
- **error**: an error shows as `<p role="alert" className="message">` after that field. Typing in either box clears it.
- **ask**: when `find` is not null, `<div className="actions">` holds `<button type="submit" aria-describedby="takeaway-gemini-hint">` reading `Ask Gemini`, or `Asking Gemini…` and disabled while it waits. After it comes `<p id="takeaway-gemini-hint" className="hint">` reading `Sends where you are, what you feel like and your food preferences to Google.` Submitting with a blank box (once trimmed) asks nothing and shows `TAKEAWAY_WHERE_FIRST`. Otherwise it calls `find` with both texts trimmed. A rejection shows the error's message. Asking again replaces the places shown.
- **no-key**: when `find` is null, there is no Ask Gemini button; `<p className="hint">` reads `TAKEAWAY_NO_KEY` in its place, and submitting the form does nothing.
- **maps-search**: while the box is not blank once trimmed, the form ends with a `<p>` holding `<a href={searchLink(where, wanted)} target="_blank" rel="noreferrer">` reading `Search on Google Maps`, with the boxes as they are now. With a blank box there is no such link.
- **results**: after the form, once `find` has answered: `<h2>` reading `Places near ` + the trimmed place that was asked about, `<p className="hint">` reading `TAKEAWAY_CAUTION`, then `<ol>` with one `<li>` per place, holding:
  - `<h3>` with its name;
  - `<p>` reading `PLACE_KIND_LABELS[kind]`, then ` · ` + `food` when the food is not empty;
  - `<p>` with the address, and `<p>` with the note, each only when it is not empty;
  - `<a href={mapsLink(place, asked)} target="_blank" rel="noreferrer">` reading `Look up ` + the name + ` on Google Maps`, where `asked` is the trimmed place that was asked about.

## Shape
The whole file:
```tsx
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
```

## Out of scope
Asking Gemini and finding the position (the page), the stylesheet (the page uses the existing `field`, `hint`,
`actions`, `message` and `subtitle` styles), saving places or the last place typed.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
