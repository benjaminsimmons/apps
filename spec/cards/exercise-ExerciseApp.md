# exercise ExerciseApp.tsx

**File:** `src/exercise/ExerciseApp.tsx`
**Tests:** `tests/exercise-ExerciseApp.test.tsx`
**Depends on:** `src/shared/AskAiPanel.tsx`, `src/shared/aiAnswer.ts`, `src/exercise/aiContext.ts`, `src/shared/storage.ts`, `src/shared/router.ts`, `src/shared/ids.ts`, `src/shared/download.ts`, `src/shared/gemini.ts`, `src/shared/driveStore.ts`, `src/shared/records.ts`, `src/exercise/types.ts`, `src/exercise/starter.ts`, `src/exercise/progress.ts`, `src/exercise/views.ts`, `src/exercise/draft.ts`, `src/exercise/howTo.ts`, `src/exercise/transfer.ts`, `src/exercise/useExercise.ts`, `src/exercise/actions.ts`, `src/exercise/ExerciseTopBar.tsx`, `src/exercise/ExerciseNav.tsx`, `src/exercise/TodayView.tsx`, `src/exercise/PlansView.tsx`, `src/exercise/PlanEditor.tsx`, `src/exercise/PlanTools.tsx`, `src/exercise/DraftPlan.tsx`, `src/exercise/TemplatesView.tsx`, `src/exercise/LibraryView.tsx`, `src/exercise/ExercisePage.tsx`, `src/exercise/ExerciseTools.tsx`, `src/exercise/ProgressView.tsx`, `src/exercise/TypesView.tsx`, `src/exercise/ExerciseTransferView.tsx`, `src/exercise/ExerciseSettingsView.tsx`, `src/exercise/ExerciseGuideView.tsx`, `src/exercise/ExerciseHowItWorksView.tsx`, `src/exercise/persist.ts`, `src/shared/drawer.ts`, `src/exercise/suggest.ts`

## Purpose
The Exercise planner's page: the top bar, the side menu, and the page the address names. It works like the Menu
and Trip planners' pages, so the apps feel the same.

## Interface
```ts
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { Route } from '../shared/router.ts'
import type { TextStore } from '../shared/storage.ts'

export interface ExerciseAppProps {
  store: TextStore
  route: Route
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  onUseDrive: (() => void) | null
  geminiKey: string
  onGeminiKey: (key: string) => void
  go: (hash: string) => void
  fetchFn: FetchLike
  /** For tests; the hook's own clock when not given. */
  clock?: () => Date
}

export function ExerciseApp(props: ExerciseAppProps): JSX.Element
```

## Rules
- **layout**: a `<div>` whose className is `planner`, plus ` menu-open` while the menu is open, holding `ExerciseTopBar`, then `<div className="planner-body">` holding `ExerciseNav`, the backdrop (only while the menu is open), then `<main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>`, exactly as in the Shape.
- **suggest-exercises**: `suggestExercises` is written exactly as in the Shape, with no `try`/`catch`: with no Gemini key it is null; otherwise it asks `askGemini(fetchFn, geminiKey, suggestPrompt(text, data))` and gives `parseSuggestReply(answer, data)`, rejecting with `new Error(SUGGEST_NOTHING)` when that is null. The Exercises page gets it as `suggest`; `onAddSuggested` adds the exercise with `actions.addExercise({ name, typeId, howTo })` and stays on the page; without a key, `suggest` is null and the page's panel says how to add one (#268 (Exercise planner: Gemini suggests exercises to add, with how to do them)).
- **menu**: the menu's state is `const drawer = useDrawer(route, 'exercise-nav')` from `../shared/drawer.ts`, which starts closed, closes on every page change and handles Escape. The top bar's button calls `drawer.toggle`, a menu link (`onPick`) calls `drawer.close`, and the backdrop calls `drawer.dismiss`. While it is open, `main` has `inert={drawer.open}`, so Tab never reaches the page behind the menu. `main` also has `tabIndex={-1}`, so dismissing a notice can hand it the keyboard. No `menuOpen` state or Escape handler of its own.
- **loading**: until `api.loaded` is true, `main` shows only `<p role="status">` reading `Loading your exercise plans…`.
- **pages**: `route.view` picks the page: `plans` (a plan's page when `route.id` is not null, otherwise the plans list), `library` (an exercise's page when `route.id` is not null, otherwise the library), `progress`, `templates`, `types`, `transfer`, `settings`, `guide` or `how-it-works`. Anything else, `''` included, is the today page.
- **today-page**: `<TodayView today={today} items={todayItems(data, today)} planInUse={livePlans(data).some((p) => p.active)} onLog={actions.addLog} />`.
- **plans-page**: `<PlansView plans={livePlans(data)} onAdd={…}>` holding `<DraftPlan draft={draftWith(null)} adjusting={false} describe={(item) => itemText(data, item)} onSave={…} />`. Adding calls `actions.addPlan(name)`; saving the draft calls `actions.saveDraft(draft)`. Either way, when that gives an id it goes to `planHash(id)` and returns true; otherwise it returns false. `planHash` is `(id: string) => routeHash({ app: 'exercise', view: 'plans', id })`.
- **plan-page**: for a live plan (found in `live(data.plans)` by `route.id`), `<PlanEditor key={plan.id} plan={plan} days={planDays(data, plan)} exercises={liveExercises(data)} measuresFor={(id) => measuresOf(data, id)} …>` with `onActive` calling `actions.setPlanActive(plan.id, active)`, `onAdd` calling `actions.addPlanItem(plan.id, input)` and `onRemove` calling `actions.removePlanItem(plan.id, itemId)`, holding `<PlanTools key={plan.id} plan={plan} …/>` (rename calls `actions.renamePlan(plan.id, name)`; copy calls `actions.copyPlan(plan.id)` and, when that gives an id, goes to `planHash(id)`; delete calls `actions.deletePlan(plan.id)` and, when that returns true, goes to `'#/exercise/plans'`), then `<DraftPlan key={plan.id} draft={draftWith(plan)} adjusting={true} describe={(item) => itemText(data, item)} onSave={(draft) => actions.adjustPlan(plan.id, draft)} />`.
- **missing-plan**: a plan's page whose id is not a live plan shows `<h1 id="view-title">` reading `Plan not found` and a `<p>` reading `This plan no longer exists.`, inside `<section aria-labelledby="view-title">`.
- **library-page**: `<LibraryView exercises={liveExercises(data)} types={liveTypes(data)} typeName={typeName} onAdd={actions.addExercise} writeHowTo={writeHowTo} suggest={suggestExercises} onAddSuggested={(s) => actions.addExercise({ name: s.name, typeId: s.typeId, howTo: s.howTo })} />`, where `typeName` is `(id: string) => live(data.types).find((t) => t.id === id)?.name ?? ''`. Adding stays on the page.
- **exercise-page**: for a live exercise (found in `live(data.exercises)` by `route.id`), with `const points = history(data, exercise.id)` and `const measures = measuresOf(data, exercise.id)`: `<ExercisePage key={exercise.id} exercise={exercise} typeName={typeName(exercise.typeId)} measures={measures} points={trendPoints(points.map((p) => p.value))} summary={trendSummary(points, measures)} logs={logRows(data, exercise.id)} today={today} onLog={actions.addLog} onDeleteLog={(id) => { actions.deleteLog(id) }}>` holding `<ExerciseTools key={exercise.id} exercise={exercise} types={liveTypes(data)} onSave={(input) => actions.updateExercise(exercise.id, input)} onDelete={…} writeHowTo={writeHowTo} />`, whose delete calls `actions.deleteExercise(exercise.id)` and, when that returns true, goes to `'#/exercise/library'`.
- **missing-exercise**: an exercise's page whose id is not a live exercise shows `<h1 id="view-title">` reading `Exercise not found` and a `<p>` reading `This exercise no longer exists.`, inside `<section aria-labelledby="view-title">`.
- **progress-page**: `<ProgressView rows={progressRows(data)} />`.
- **templates-page**: `<TemplatesView templates={TEMPLATES} onUse={…} />`; using one calls `actions.applyTemplate(template)` and, when that gives an id, goes to `planHash(id)`.
- **types-page**: `<TypesView types={liveTypes(data)} usesOf={(id) => typeUses(data, id)} onAdd={actions.addType} onDelete={(id) => { actions.deleteType(id) }} />`.
- **draft**: `draftWith` is written exactly as in the Shape, with no `try`/`catch`: with no Gemini key (`''`) it gives null; otherwise a function that asks `askGemini(fetchFn, geminiKey, draftPrompt(text, data, base))` and gives `parseDraftReply(answer, data)`, rejecting with `new Error(DRAFT_NOTHING)` when that is null. Errors from `askGemini` (such as `GEMINI_BAD_KEY`) pass through unchanged and the draft box shows them.
- **transfer-page**: `<ExerciseTransferView onExport={…} onRestore={actions.restore} message={api.message} />`, with `onExport` saving `exportJson(data)` as `'exercise-backup-' + today + '.json'` (`application/json`) with `downloadText(document, …)`, where `today` is the one from `useExercise` (never `new Date()` or `toISOString` for the name). It never calls `go`.
- **ai-current**: the `AskAiPanel` gets `current={data}`, written straight before `context=`, so it can list Gemini's changes for picking ("Apps: Ask an AI shows each of Gemini's changes so you pick which to apply"). Nothing else in the file changes.
- **ai-panel**: the transfer page passes `aiPanel={<AskAiPanel appName="Exercise planner" schemaUrl={new URL('schemas/exercise.schema.json', document.baseURI).href} task="change-data" current={data} context={exerciseContext(data, today)} askGemini={props.geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, props.geminiKey, prompt)} />}` to `ExerciseTransferView` (#321 (Apps: write and improve prompts for other AI, with the app's own context)). It also passes `isFile={canParse(parseJson)}` (`canParse` from `'../shared/aiAnswer.ts'`), `today={today}`, `pages={data.pages}`, `onSavePage={actions.savePage}`, `onRenamePage={actions.renamePage}` and `onDeletePage={actions.deletePage}`, and `onApply` and `onUndo` written exactly as in the Shape: `answerUndo` is `useState<ExerciseAnswerUndo | null>(null)`, `onApply` keeps the `undo` that `actions.applyAnswer` gives and returns its `count`, or null when it gives null, and `onUndo` calls `actions.undoAnswer(answerUndo)` and clears it ("Apps: the Ask an AI panel opens Gemini's answer in a new page, as a file or a checked web page, not as text on the page"). Import `AskAiPanel` from `'../shared/AskAiPanel.tsx'` and `exerciseContext` from `'./aiContext.ts'`.
- **answer-undo**: `const [answerUndo, setAnswerUndo] = useState<ExerciseAnswerUndo | null>(null)` is one line near the top of `ExerciseApp`, straight after `const actions = useMemo(...)` and before `useDrawer`, exactly as in the Shape. It is never inside a page's branch, an `if` or a callback, and it is never written `React.useState`: `useState` comes from the import line `import { useEffect, useMemo, useState } from 'react'`. It always has the type argument `<ExerciseAnswerUndo | null>`, and `ExerciseAnswerUndo` is imported as a type from `'./actions.ts'`. `onApply`'s parameter `text` is passed to `actions.applyAnswer(text)`.
- **how-to**: `writeHowTo` is written exactly as in the Shape, with no `try`/`catch`: with no Gemini key it gives null; otherwise a function that finds the type in `live(data.types)` by id and asks `askGemini(fetchFn, geminiKey, howToPrompt(name, type name or `''`, type measures or `[]`))`, giving `parseHowTo(answer)` and rejecting with `new Error(HOWTO_NOTHING)` when that is `''`. Errors from `askGemini` pass through unchanged and the form shows them. It is passed to `LibraryView` and `ExerciseTools` (#263 (Exercise planner: how-to descriptions, filled in by Gemini)).
- **settings-page**: `<ExerciseSettingsView storeLabel={store.label} … hasGeminiKey={geminiKey !== ''} />` with the store and key props passed through.
- **messages**: when `api.message` is not empty and the page is not `transfer` (which shows it under the button pressed), `main` starts with `<p role="alert" className="message">` with it and a `type="button"` button `Dismiss` that calls `api.clearMessage()`. When `api.saveState` is `'failed'`, `<p role="alert" className="message">` reading `Your last change could not be saved. Check where your exercise plans are saved in Settings.`
- **page-change**: an effect on the page and `route.id` calls `api.clearMessage()`, so a message never follows you to another page.
- **current**: the menu's `current` is the page's name (`today` for the today page); a plan's page is `'plans'` and an exercise's page is `'library'`. The menu's counts are `livePlans(data).length` and `liveExercises(data).length`.

## Shape
The whole file, exactly:
```tsx
import { useEffect, useMemo, useState } from 'react'
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { routeHash, type Route } from '../shared/router.ts'
import { useDrawer } from '../shared/drawer.ts'
import type { TextStore } from '../shared/storage.ts'
import { newId } from '../shared/ids.ts'
import { downloadText } from '../shared/download.ts'
import { askGemini } from '../shared/gemini.ts'
import { live } from '../shared/records.ts'
import type { Plan } from './types.ts'
import { TEMPLATES } from './starter.ts'
import { history, trendPoints, trendSummary } from './progress.ts'
import { itemText, liveExercises, livePlans, liveTypes, logRows, measuresOf, planDays, progressRows, todayItems, typeUses } from './views.ts'
import { DRAFT_NOTHING, draftPrompt, parseDraftReply, type PlanDraft } from './draft.ts'
import { HOWTO_NOTHING, howToPrompt, parseHowTo } from './howTo.ts'
import { SUGGEST_NOTHING, parseSuggestReply, suggestPrompt, type SuggestedExercise } from './suggest.ts'
import { exportJson, parseJson } from './transfer.ts'
import { useExercise } from './useExercise.ts'
import { exerciseActions, type ExerciseAnswerUndo } from './actions.ts'
import { ExerciseTopBar } from './ExerciseTopBar.tsx'
import { ExerciseNav } from './ExerciseNav.tsx'
import { TodayView } from './TodayView.tsx'
import { PlansView } from './PlansView.tsx'
import { PlanEditor } from './PlanEditor.tsx'
import { PlanTools } from './PlanTools.tsx'
import { DraftPlan } from './DraftPlan.tsx'
import { TemplatesView } from './TemplatesView.tsx'
import { LibraryView } from './LibraryView.tsx'
import { ExercisePage } from './ExercisePage.tsx'
import { ExerciseTools } from './ExerciseTools.tsx'
import { ProgressView } from './ProgressView.tsx'
import { TypesView } from './TypesView.tsx'
import { ExerciseTransferView } from './ExerciseTransferView.tsx'
import { ExerciseSettingsView } from './ExerciseSettingsView.tsx'
import { ExerciseGuideView } from './ExerciseGuideView.tsx'
import { ExerciseHowItWorksView } from './ExerciseHowItWorksView.tsx'
import { exerciseContext } from './aiContext.ts'
import { AskAiPanel } from '../shared/AskAiPanel.tsx'
import { canParse } from '../shared/aiAnswer.ts'

export interface ExerciseAppProps {
  store: TextStore
  route: Route
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  onUseDrive: (() => void) | null
  geminiKey: string
  onGeminiKey: (key: string) => void
  go: (hash: string) => void
  fetchFn: FetchLike
  /** For tests; the hook's own clock when not given. */
  clock?: () => Date
}

export function ExerciseApp(props: ExerciseAppProps): JSX.Element {
  const { store, route, go } = props
  const api = useExercise(store, props.clock)
  const { data, today } = api
  const actions = useMemo(() => exerciseActions(api.run, newId), [api.run])
  const [answerUndo, setAnswerUndo] = useState<ExerciseAnswerUndo | null>(null)
  const drawer = useDrawer(route, 'exercise-nav')
  const known = ['plans', 'library', 'progress', 'templates', 'types', 'transfer', 'settings', 'guide', 'how-it-works']
  const page = known.includes(route.view) ? route.view : 'today'
  const plan = page === 'plans' && route.id !== null ? live(data.plans).find((p) => p.id === route.id) ?? null : null
  const exercise = page === 'library' && route.id !== null ? live(data.exercises).find((e) => e.id === route.id) ?? null : null
  const clearMessage = api.clearMessage
  useEffect(() => { clearMessage() }, [page, route.id, clearMessage])
  const planHash = (id: string) => routeHash({ app: 'exercise', view: 'plans', id })
  const typeName = (id: string) => live(data.types).find((t) => t.id === id)?.name ?? ''
  const draftWith = (base: Plan | null) => props.geminiKey === '' ? null : async (text: string): Promise<PlanDraft> => {
    const answer = await askGemini(props.fetchFn, props.geminiKey, draftPrompt(text, data, base))
    const found = parseDraftReply(answer, data)
    if (found === null) throw new Error(DRAFT_NOTHING)
    return found
  }
  const writeHowTo = props.geminiKey === '' ? null : async (name: string, typeId: string): Promise<string> => {
    const type = live(data.types).find((t) => t.id === typeId)
    const answer = await askGemini(props.fetchFn, props.geminiKey, howToPrompt(name, type?.name ?? '', type?.measures ?? []))
    const text = parseHowTo(answer)
    if (text === '') throw new Error(HOWTO_NOTHING)
    return text
  }
  const suggestExercises = props.geminiKey === '' ? null : async (text: string): Promise<SuggestedExercise[]> => {
    const answer = await askGemini(props.fetchFn, props.geminiKey, suggestPrompt(text, data))
    const found = parseSuggestReply(answer, data)
    if (found === null) throw new Error(SUGGEST_NOTHING)
    return found
  }

  // `content` starts as null, so it is always assigned; every page branch below sets it, one branch per page, as in the rules.
  let content: JSX.Element | null = null

  if (page === 'today') {
    content = <TodayView today={today} items={todayItems(data, today)} planInUse={livePlans(data).some((p) => p.active)} onLog={actions.addLog} />
  } else if (page === 'plans') {
    if (plan === null) {
      if (route.id !== null) {
        content = (
          <section aria-labelledby="view-title">
            <h1 id="view-title">Plan not found</h1>
            <p>This plan no longer exists.</p>
          </section>
        )
      } else {
        content = (
          <PlansView plans={livePlans(data)} onAdd={(name) => {
            const id = actions.addPlan(name)
            if (id !== null) {
              go(planHash(id))
              return true
            }
            return false
          }}>
            <DraftPlan 
              draft={draftWith(null)} 
              adjusting={false} 
              describe={(item) => itemText(data, item)} 
              onSave={(draft) => {
                const id = actions.saveDraft(draft)
                if (id !== null) {
                  go(planHash(id))
                  return true
                }
                return false
              }} 
            />
          </PlansView>
        )
      }
    } else {
      content = (
        <>
          <PlanEditor 
            key={plan.id} 
            plan={plan} 
            days={planDays(data, plan)} 
            exercises={liveExercises(data)} 
            measuresFor={(id) => measuresOf(data, id)} 
            onActive={(active) => actions.setPlanActive(plan.id, active)} 
            onAdd={(input) => actions.addPlanItem(plan.id, input)} 
            onRemove={(itemId) => actions.removePlanItem(plan.id, itemId)}
          >
            <PlanTools 
              key={plan.id} 
              plan={plan} 
              onRename={(name) => actions.renamePlan(plan.id, name)} 
              onCopy={() => {
                const id = actions.copyPlan(plan.id)
                if (id !== null) {
                  go(planHash(id))
                }
              }} 
              onDelete={() => {
                if (actions.deletePlan(plan.id)) {
                  go('#/exercise/plans')
                }
              }} 
            />
            <DraftPlan 
              draft={draftWith(plan)} 
              adjusting={true} 
              describe={(item) => itemText(data, item)} 
              onSave={(draft) => {
                const ok = actions.adjustPlan(plan.id, draft)
                if (ok) {
                  // The plan is already updated by adjustPlan
                }
                return ok
              }} 
            />
          </PlanEditor>
        </>
      )
    }
  } else if (page === 'library') {
    if (exercise === null) {
      if (route.id !== null) {
        content = (
          <section aria-labelledby="view-title">
            <h1 id="view-title">Exercise not found</h1>
            <p>This exercise no longer exists.</p>
          </section>
        )
      } else {
        content = <LibraryView exercises={liveExercises(data)} types={liveTypes(data)} typeName={typeName} onAdd={actions.addExercise} writeHowTo={writeHowTo} suggest={suggestExercises} onAddSuggested={(s) => actions.addExercise({ name: s.name, typeId: s.typeId, howTo: s.howTo })} />
      }
    } else {
      const points = history(data, exercise.id)
      const measures = measuresOf(data, exercise.id)
      content = (
        <>
          <ExercisePage 
            key={exercise.id} 
            exercise={exercise} 
            typeName={typeName(exercise.typeId)} 
            measures={measures} 
            points={trendPoints(points.map((p) => p.value))} 
            summary={trendSummary(points, measures)} 
            logs={logRows(data, exercise.id)} 
            today={today} 
            onLog={actions.addLog} 
            onDeleteLog={(id) => { actions.deleteLog(id) }} 
          >
            <ExerciseTools 
              key={exercise.id} 
              exercise={exercise} 
              types={liveTypes(data)} 
              onSave={(input) => actions.updateExercise(exercise.id, input)} 
              onDelete={() => {
                if (actions.deleteExercise(exercise.id)) {
                  go('#/exercise/library')
                }
              }} 
              writeHowTo={writeHowTo} 
            />
          </ExercisePage>
        </>
      )
    }
  } else if (page === 'progress') {
    content = <ProgressView rows={progressRows(data)} />
  } else if (page === 'templates') {
    content = <TemplatesView templates={TEMPLATES} onUse={(template) => {
      const id = actions.applyTemplate(template)
      if (id !== null) {
        go(planHash(id))
      }
    }} />
  } else if (page === 'types') {
    content = <TypesView types={liveTypes(data)} usesOf={(id) => typeUses(data, id)} onAdd={actions.addType} onDelete={(id) => { actions.deleteType(id) }} />
  } else if (page === 'transfer') {
    content = <ExerciseTransferView onExport={() => {
      const todayStr = today
      downloadText(document, 'exercise-backup-' + todayStr + '.json', exportJson(data), 'application/json')
    }} onRestore={actions.restore} message={api.message} aiPanel={<AskAiPanel appName="Exercise planner" schemaUrl={new URL('schemas/exercise.schema.json', document.baseURI).href} task="change-data" current={data} context={exerciseContext(data, today)} askGemini={props.geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, props.geminiKey, prompt)} isFile={canParse(parseJson)} today={today} onApply={(text: string) => { const r = actions.applyAnswer(text); if (r === null) return null; setAnswerUndo(r.undo); return r.count }} onUndo={() => { if (answerUndo === null || !actions.undoAnswer(answerUndo)) return false; setAnswerUndo(null); return true }} pages={data.pages} onSavePage={actions.savePage} onRenamePage={actions.renamePage} onDeletePage={actions.deletePage} />} />
  } else if (page === 'settings') {
    content = <ExerciseSettingsView storeLabel={store.label} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} />
  } else if (page === 'guide') {
    content = <ExerciseGuideView />
  } else if (page === 'how-it-works') {
    content = <ExerciseHowItWorksView />
  }

  return (
    <div className={drawer.open ? 'planner menu-open' : 'planner'}>
      <ExerciseTopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} />
      <div className="planner-body">
        <ExerciseNav plans={livePlans(data).length} exercises={liveExercises(data).length} current={page} onPick={drawer.close} />
        {drawer.open && <div className="backdrop" aria-hidden="true" onClick={drawer.dismiss} />}
        <main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>
          {api.message !== '' && page !== 'transfer' && <p role="alert" className="message">{api.message} <button type="button" onClick={api.clearMessage}>Dismiss</button></p>}
          {api.saveState === 'failed' && <p role="alert" className="message">Your last change could not be saved. Check where your exercise plans are saved in Settings.</p>}
          {api.loaded ? content : <p role="status">Loading your exercise plans…</p>}
        </main>
      </div>
    </div>
  )
}
```
`TextStore`, `Route` and `FetchLike` are used only in `ExerciseAppProps`. `page` is already `'plans'` or `'library'` on a plan's or an exercise's page, so `current={page}` covers the **current** rule. No `any` anywhere.

## Out of scope
Choosing the storage (the app does that), the stylesheet.
