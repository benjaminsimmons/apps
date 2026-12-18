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
    const onApply = props.geminiKey === '' ? undefined : (text: string) => { 
      const r = actions.applyAnswer(text); 
      if (r === null) return null; 
      setAnswerUndo(r.undo); 
      return r.count 
    }
    const onUndo = props.geminiKey === '' ? undefined : () => { 
      if (answerUndo === null || !actions.undoAnswer(answerUndo)) return false; 
      setAnswerUndo(null); 
      return true 
    }
    content = <ExerciseTransferView onExport={() => {
      const todayStr = today
      downloadText(document, 'exercise-backup-' + todayStr + '.json', exportJson(data), 'application/json')
    }} onRestore={actions.restore} message={api.message} aiPanel={<AskAiPanel 
      appName="Exercise planner" 
      schemaUrl={new URL('schemas/exercise.schema.json', document.baseURI).href} 
      task="change-data" 
      current={data} 
      context={exerciseContext(data, today)} 
      askGemini={props.geminiKey === '' ? undefined : (prompt: string) => askGemini(props.fetchFn, props.geminiKey, prompt)} 
      isFile={canParse(parseJson)} 
      today={today} 
      onApply={onApply} 
      onUndo={onUndo} 
      pages={data.pages} 
      onSavePage={actions.savePage} 
      onRenamePage={actions.renamePage} 
      onDeletePage={actions.deletePage} 
    />} />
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
