import { useState, type JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import type { PrefsInput } from './prefs.ts'
import { TAKEAWAY_NOTHING, parseTakeawayReply, takeawayPrompt, type FoodPlace } from './takeaways.ts'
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
  const find = geminiKey === '' ? null : async (where: string, wanted: string): Promise<FoodPlace[]> => {
    const answer = await askGemini(props.fetchFn, geminiKey, takeawayPrompt(where, wanted, prefs))
    const found = parseTakeawayReply(answer)
    if (found === null) throw new Error(TAKEAWAY_NOTHING)
    return found
  }
  return <TakeawaysView find={find} locate={geo === null ? null : () => findHere(geo)} />
}
