# exercise LibraryPage.tsx

**File:** `src/exercise/LibraryPage.tsx`
**Tests:** `tests/exercise-LibraryPage.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/gemini.ts`, `src/shared/records.ts`, `src/exercise/types.ts`, `src/exercise/actions.ts`, `src/exercise/howTo.ts`, `src/exercise/progress.ts`, `src/exercise/suggest.ts`, `src/exercise/views.ts`, `src/exercise/ExercisePage.tsx`, `src/exercise/ExerciseTools.tsx`, `src/exercise/LibraryView.tsx`

## Purpose
Exercise planner's library: every exercise when `exerciseId` is null, otherwise that exercise with its progress, each with Gemini's help.

## Interface
```ts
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

export function LibraryPage(props: LibraryPageProps): JSX.Element
```

## Rules
- **missing**: an `exerciseId` that is not a live exercise shows `Exercise not found` as the page title and `This exercise no longer exists.`
- **suggest**: `suggest`: with no Gemini key it is null; otherwise it asks Gemini and throws `new Error(SUGGEST_NOTHING)` when the answer holds nothing usable. No `try`/`catch`: other errors pass through, and the view shows them. Adding one stays in the library.
- **how-to**: `writeHowTo`: with no Gemini key it is null; otherwise it asks Gemini and throws `new Error(HOWTO_NOTHING)` when the answer holds nothing usable. No `try`/`catch`: other errors pass through, and the view shows them. The prompt holds the type's name and measures.
- **exercise**: the exercise's page gets its trend points, summary and logs from `history`, `trendPoints`, `trendSummary` and `logRows`.
- **delete**: `onDeleted` is called only when `actions.deleteExercise` returns true. `ExercisePage` and `ExerciseTools` have `key={exercise.id}`.

## Out of scope
The boxes and wording, which are in the views.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
