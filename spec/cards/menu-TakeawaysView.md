# menu TakeawaysView.tsx

**File:** `src/menu/TakeawaysView.tsx`
**Tests:** `tests/menu-TakeawaysView.test.tsx`
**Depends on:** `src/menu/takeaways.ts`, `src/shared/geminiSources.ts`

## Purpose
The Takeaways nearby page ("Menu planner: ask Gemini for takeaways nearby"): say where you are (typed, or filled
in by the browser), and what you feel like. Then search Google Maps, which needs no key, or have Gemini look up
restaurants and takeaway shops on Google, each with a link to look it up on the map, and the Google sources it used
listed under the places (build review round 1: "Show the Google sources with the results").

## Interface
```ts
import type { JSX } from 'react'
import type { TakeawayFind } from './takeaways.ts'

export interface TakeawaysViewProps {
  /** Asks Gemini, with Google Search, for places near `where`. Null when there is no Gemini key. Rejects with a message to show. */
  find: ((where: string, wanted: string) => Promise<TakeawayFind>) | null
  /** Asks the browser where this device is, as text for the box. Null when the browser cannot. Rejects with a message to show. */
  locate: (() => Promise<string>) | null
}

export const TAKEAWAY_WHERE_FIRST = 'Write where you are first.'
export const TAKEAWAY_NO_KEY = 'With your own Gemini key in Settings, Gemini can look up places on Google and say why each one suits you.'
export const TAKEAWAY_CAUTION = "Google can be out of date, and Gemini can get a place's details wrong. Check each one on the map before you go or order, and ask the place about allergies yourself."
export const TAKEAWAY_SOURCES = 'Gemini found these places with Google Search. These are the pages it used.'
export const TAKEAWAY_UNCHECKED = 'Gemini did not search Google this time, so these places come from its memory and may not be real. Check each one on Google Maps.'

export function TakeawaysView(props: TakeawaysViewProps): JSX.Element
```

## Rules
- **heading**: `<section aria-labelledby="view-title">`, `<h1 id="view-title">` reading `Takeaways nearby`, then `<p className="subtitle">` reading `Say where you are and what you feel like, then search Google Maps, or have Gemini look up restaurants and takeaway shops nearby on Google.`
- **where-box**: a `<form>`, then a `<div className="field">` with `<label htmlFor="takeaway-where">` reading `Where are you?`, `<input id="takeaway-where" type="text" autoComplete="off" aria-describedby="takeaway-where-hint">` and `<p id="takeaway-where-hint" className="hint">` reading `A suburb, town or street, such as "Newtown, Sydney".` No `required` attribute.
- **locate**: when `locate` is not null, after that field, `<button type="button" className="secondary">` reading `Use my location`, or `Finding you…` and disabled while it waits. Its answer replaces the text in the box; a rejection shows the error's message as the alert. When `locate` is null there is no such button.
- **wanted-box**: then a `<div className="field">` with `<label htmlFor="takeaway-wanted">` reading `What do you feel like?` and `<textarea id="takeaway-wanted" rows={2}>`.
- **error**: an error shows as `<p role="alert" className="message">` after that field. Typing in either box clears it.
- **ask**: when `find` is not null, `<div className="actions">` holds `<button type="submit" aria-describedby="takeaway-gemini-hint">` reading `Ask Gemini`, or `Asking Gemini…` and disabled while it waits. After it comes `<p id="takeaway-gemini-hint" className="hint">` reading `Sends where you are, what you feel like and your food preferences to Google.` Submitting with a blank box (once trimmed) asks nothing and shows `TAKEAWAY_WHERE_FIRST`. Otherwise it calls `find` with both texts trimmed. A rejection shows the error's message. Asking again replaces the places shown.
- **no-key**: when `find` is null, there is no Ask Gemini button; `<p className="hint">` reads `TAKEAWAY_NO_KEY` in its place, and submitting the form does nothing.
- **maps-search**: while the box is not blank once trimmed, the form ends with a `<p>` holding `<a href={searchLink(where, wanted)} target="_blank" rel="noreferrer">` reading `Search on Google Maps`, with the boxes as they are now. With a blank box there is no such link. It stays below an error, so a "live search is not available" message points to it.
- **results**: after the form, once `find` has answered: `<h2>` reading `Places near ` + the trimmed place that was asked about, `<p className="hint">` reading `TAKEAWAY_CAUTION`, then `<ol>` with one `<li>` per place, holding:
  - `<h3>` with its name;
  - `<p>` reading `PLACE_KIND_LABELS[kind]`, then ` · ` + `food` when the food is not empty;
  - `<p>` with the address, and `<p>` with the note, each only when it is not empty;
  - `<a href={mapsLink(place, asked)} target="_blank" rel="noreferrer">` reading `Look up ` + the name + ` on Google Maps`, where `asked` is the trimmed place that was asked about.
- **sources**: after the list, `<h2>` reading `Google sources`. When the answer has sources or searches: `<p className="hint">` reading `TAKEAWAY_SOURCES`; then, when there are sources, `<ul aria-label="Pages Gemini used">` with one `<li>` per source holding `<a href={source.uri} target="_blank" rel="noreferrer">` reading its title; then, when there are searches, `<p>` reading `What Gemini searched Google for:` and `<ul aria-label="Searches Gemini made">` with one `<li>` per search holding `<a href={searchUrl(query)} target="_blank" rel="noreferrer">` reading the search (`searchUrl` from `../shared/geminiSources.ts`).
- **sources-none**: when the answer has neither sources nor searches, the heading is followed only by `<p className="hint">` reading `TAKEAWAY_UNCHECKED`.

## Shape
The answer is kept with the place asked about:
```tsx
const [found, setFound] = useState<(TakeawayFind & { asked: string }) | null>(null)
// in ask:
setFound({ ...(await props.find(asked, wanted.trim())), asked })
```
After the `</ol>`:
```tsx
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
    {/* the searches the same way, after <p>What Gemini searched Google for:</p> */}
  </>
)}
```

## Out of scope
Asking Gemini and finding the position (the page), the stylesheet (the page uses the existing `field`, `hint`,
`actions`, `message` and `subtitle` styles), saving places or the last place typed.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { PLACE_KIND_LABELS, mapsLink, searchLink, type FoodPlace } from './takeaways.ts'
=======
import { searchUrl } from '../shared/geminiSources.ts'
import { PLACE_KIND_LABELS, mapsLink, searchLink, type TakeawayFind } from './takeaways.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  /** Asks Gemini for places near `where`. Null when there is no Gemini key. Rejects with a message to show. */
  find: ((where: string, wanted: string) => Promise<FoodPlace[]>) | null
=======
  /** Asks Gemini, with Google Search, for places near `where`. Null when there is no Gemini key. Rejects with a message to show. */
  find: ((where: string, wanted: string) => Promise<TakeawayFind>) | null
>>>>>>> REPLACE
<<<<<<< SEARCH
export const TAKEAWAY_NO_KEY = 'With your own Gemini key in Settings, Gemini can suggest places and say why each one suits you.'
export const TAKEAWAY_CAUTION = 'Gemini can name a place that has closed or moved, or get its details wrong. Check each one on the map before you go or order, and ask the place about allergies yourself.'
=======
export const TAKEAWAY_NO_KEY = 'With your own Gemini key in Settings, Gemini can look up places on Google and say why each one suits you.'
export const TAKEAWAY_CAUTION = "Google can be out of date, and Gemini can get a place's details wrong. Check each one on the map before you go or order, and ask the place about allergies yourself."
export const TAKEAWAY_SOURCES = 'Gemini found these places with Google Search. These are the pages it used.'
export const TAKEAWAY_UNCHECKED = 'Gemini did not search Google this time, so these places come from its memory and may not be real. Check each one on Google Maps.'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const [found, setFound] = useState<{ asked: string; places: FoodPlace[] } | null>(null)
=======
  const [found, setFound] = useState<(TakeawayFind & { asked: string }) | null>(null)
>>>>>>> REPLACE
<<<<<<< SEARCH
      const places = await props.find(asked, wanted.trim())
      setFound({ asked, places })
=======
      setFound({ ...(await props.find(asked, wanted.trim())), asked })
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p className="subtitle">Say where you are and what you feel like, then search Google Maps, or have Gemini suggest restaurants and takeaway shops nearby.</p>
=======
      <p className="subtitle">Say where you are and what you feel like, then search Google Maps, or have Gemini look up restaurants and takeaway shops nearby on Google.</p>
>>>>>>> REPLACE
<<<<<<< SEARCH
          </ol>
        </>
=======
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
>>>>>>> REPLACE
```
