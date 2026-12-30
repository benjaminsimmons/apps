import { useState, type JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { GEMINI_NO_SEARCH, GEMINI_SEARCH_LIMIT, askGeminiSearch, type GeminiSearchAnswer } from '../shared/gemini.ts'
import type { PrefsInput } from './prefs.ts'
import { TAKEAWAY_NOTHING, TAKEAWAY_TRY_MAPS, parseTakeawayReply, takeawayPrompt, type TakeawayFind } from './takeaways.ts'
import { browserGeo, findHere, type GeoLike } from './myLocation.ts'
import { TakeawaysView } from './TakeawaysView.tsx'

export interface TakeawaysPageProps {
  /** The household's food preferences (`currentPrefs(data)`). */
  prefs: PrefsInput
  geminiKey: string
  fetchFn: FetchLike
  /** For tests; `browserGeo(window)` when not given. Null means the browser cannot tell where it is. */
  geo?: GeoLike | null
}

export function TakeawaysPage(props: TakeawaysPageProps): JSX.Element {
  const { prefs, geminiKey } = props
  const [geo] = useState<GeoLike | null>(() => (props.geo !== undefined ? props.geo : browserGeo(window)))
  const find = geminiKey === '' ? null : async (where: string, wanted: string): Promise<TakeawayFind> => {
    let answer: GeminiSearchAnswer
    try {
      answer = await askGeminiSearch(props.fetchFn, geminiKey, takeawayPrompt(where, wanted, prefs))
    } catch (e) {
      if (e instanceof Error && [GEMINI_NO_SEARCH, GEMINI_SEARCH_LIMIT].some((m) => e.message.startsWith(m))) throw new Error(e.message + '\n' + TAKEAWAY_TRY_MAPS, { cause: e })
      throw e
    }
    const places = parseTakeawayReply(answer.text)
    if (places === null) throw new Error(TAKEAWAY_NOTHING)
    return { places, sources: answer.sources, searches: answer.searches }
  }
  return <TakeawaysView find={find} locate={geo === null ? null : () => findHere(geo)} />
}
