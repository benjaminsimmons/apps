import type { JSX, ReactNode } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import type { MenuData } from './types.ts'
import { currentWeek } from './currentWeek.ts'
import type { MenuActions } from './actions.ts'
import type { SpokenDate } from './phrase.ts'
import type { Listener } from '../shared/speech.ts'
import { DATES_NOTHING, datesPrompt, parseDatesReply } from './speechAi.ts'
import { weekItems } from './views.ts'
import { weekMeals } from './week.ts'
import { DatesView } from './DatesView.tsx'

export interface DatesPageProps {
  data: MenuData
  today: string
  actions: MenuActions
  /** The browser's listening, or null when it cannot listen. */
  listener: Listener | null
  geminiKey: string
  fetchFn: FetchLike
  /** The week inside a sentence, `planPhrase`. */
  week?: string
  /** The row of weeks. */
  plans?: ReactNode
}

/** Menu planner's page for saying or typing best-before dates. */
export function DatesPage(props: DatesPageProps): JSX.Element {
  const { data, today, geminiKey } = props
  const items = weekItems(data)
  const readWithAi = geminiKey === '' ? null : async (text: string): Promise<SpokenDate[]> => {
    const answer = await askGemini(props.fetchFn, geminiKey, datesPrompt(text, items.map((i) => i.name), today))
    const found = parseDatesReply(answer)
    if (found === null) throw new Error(DATES_NOTHING)
    return found
  }
  return <DatesView items={items} nothingToCheck={items.length === 0 && weekMeals(data).length > 0} listener={props.listener} readWithAi={readWithAi} today={today} week={props.week} plan={currentWeek(data)?.id} plans={props.plans} onRecord={props.actions.recordDates} />
}
