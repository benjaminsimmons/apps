import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import { liveFreezer } from './freezer.ts'
import type { FreezerActions } from './freezerActions.ts'
import { FREEZER_NOTHING, freezerPrompt, parseFreezerReply, type FreezerIdea } from './freezerAi.ts'
import { FreezerItemPage } from './FreezerItemPage.tsx'
import { freezerRows } from './freezerRows.ts'
import { FreezerView } from './FreezerView.tsx'
import { SuggestMeals } from './SuggestMeals.tsx'
import type { DateString, MenuData } from './types.ts'

export interface FreezerPageProps {
  data: MenuData
  /** The snack or dessert to show, or null for the list. */
  itemId: string | null
  today: DateString
  actions: FreezerActions
  geminiKey: string
  fetchFn: FetchLike
  /** Shows one snack or dessert, or the list for null. */
  onShow: (id: string | null) => void
}

/** Snacks and desserts for the freezer: the list, or one of them. */
export function FreezerPage(props: FreezerPageProps): JSX.Element {
  const { data, itemId, today, actions, geminiKey } = props
  if (itemId !== null) {
    const item = liveFreezer(data).find((i) => i.id === itemId)
    if (item === undefined) {
      return (
        <section aria-labelledby="view-title">
          <h1 id="view-title">Not found</h1>
          <p>This snack or dessert no longer exists. <a href="#/menu/freezer">All freezer snacks</a></p>
        </section>
      )
    }
    return <FreezerItemPage key={item.id} data={data} item={item} today={today} actions={actions} geminiKey={geminiKey} fetchFn={props.fetchFn} onDeleted={() => props.onShow(null)} />
  }
  const suggest = geminiKey === '' ? null : async (text: string): Promise<FreezerIdea[]> => {
    const found = parseFreezerReply(await askGemini(props.fetchFn, geminiKey, freezerPrompt(text, data)), data)
    if (found === null) throw new Error(FREEZER_NOTHING)
    return found
  }
  return (
    <FreezerView snacks={freezerRows(data, 'snack', today)} desserts={freezerRows(data, 'dessert', today)}
      onAdd={(input) => {
        const id = actions.add(input)
        if (id !== null) props.onShow(id)
        return id !== null
      }}
      onTake={actions.takeOne} onPutBack={(id, made) => { actions.putBack(id, made) }} onPlan={(id) => { actions.planBatch(id) }} onCancel={(id) => { actions.cancelBatch(id) }}
      ideas={<SuggestMeals suggest={suggest} onAdd={actions.addIdea} title="Suggest snacks and desserts with Gemini" added="Added to your freezer snacks."
        about={(idea) => (idea.kind === 'dessert' ? 'Dessert' : 'Snack') + ' · a batch makes ' + idea.makes + ' · keeps about ' + idea.months + (idea.months === 1 ? ' month' : ' months')} />} />
  )
}
