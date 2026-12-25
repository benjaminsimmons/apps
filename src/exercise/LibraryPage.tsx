import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import { live } from '../shared/records.ts'
import type { ExerciseData } from './types.ts'
import type { ExerciseActions } from './actions.ts'
import { HOWTO_NOTHING, howToPrompt, parseHowTo } from './howTo.ts'
import { history, trendPoints, trendSummary } from './progress.ts'
import { SUGGEST_NOTHING, parseSuggestReply, suggestPrompt, type SuggestedExercise } from './suggest.ts'
import { liveExercises, liveTypes, logRows, measuresOf } from './views.ts'
import { ExercisePage } from './ExercisePage.tsx'
import { ExerciseTools } from './ExerciseTools.tsx'
import { LibraryView } from './LibraryView.tsx'

export interface LibraryPageProps {
  data: ExerciseData
  /** The exercise the address names, or null for the whole library. */
  exerciseId: string | null
  today: string
  actions: ExerciseActions
  geminiKey: string
  fetchFn: FetchLike
  /** Called after the exercise is deleted. */
  onDeleted: () => void
}

/** Exercise planner's library, or one exercise with its progress, each with Gemini's help. */
export function LibraryPage(props: LibraryPageProps): JSX.Element {
  const { data, exerciseId, actions, geminiKey } = props
  const typeName = (id: string) => live(data.types).find((t) => t.id === id)?.name ?? ''
  const writeHowTo = geminiKey === '' ? null : async (name: string, typeId: string): Promise<string> => {
    const type = live(data.types).find((t) => t.id === typeId)
    const answer = await askGemini(props.fetchFn, geminiKey, howToPrompt(name, type?.name ?? '', type?.measures ?? []))
    const text = parseHowTo(answer)
    if (text === '') throw new Error(HOWTO_NOTHING)
    return text
  }
  if (exerciseId === null) {
    const suggest = geminiKey === '' ? null : async (text: string): Promise<SuggestedExercise[]> => {
      const answer = await askGemini(props.fetchFn, geminiKey, suggestPrompt(text, data))
      const found = parseSuggestReply(answer, data)
      if (found === null) throw new Error(SUGGEST_NOTHING)
      return found
    }
    return <LibraryView exercises={liveExercises(data)} types={liveTypes(data)} typeName={typeName} onAdd={actions.addExercise}
      writeHowTo={writeHowTo} suggest={suggest} onAddSuggested={(s) => actions.addExercise({ name: s.name, typeId: s.typeId, howTo: s.howTo })} />
  }
  const exercise = live(data.exercises).find((e) => e.id === exerciseId)
  if (exercise === undefined) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Exercise not found</h1>
        <p>This exercise no longer exists.</p>
      </section>
    )
  }
  const points = history(data, exercise.id)
  const measures = measuresOf(data, exercise.id)
  return (
    <ExercisePage key={exercise.id} exercise={exercise} typeName={typeName(exercise.typeId)} measures={measures}
      points={trendPoints(points.map((p) => p.value))} summary={trendSummary(points, measures)} logs={logRows(data, exercise.id)}
      today={props.today} onLog={actions.addLog} onDeleteLog={(id) => { actions.deleteLog(id) }}>
      <ExerciseTools key={exercise.id} exercise={exercise} types={liveTypes(data)} onSave={(input) => actions.updateExercise(exercise.id, input)}
        onDelete={() => { if (actions.deleteExercise(exercise.id)) props.onDeleted() }} writeHowTo={writeHowTo} />
    </ExercisePage>
  )
}
