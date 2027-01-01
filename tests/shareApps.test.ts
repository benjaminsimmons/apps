// What each app sends when one thing is ticked, and what stays each person's own.
import { describe, expect, it } from 'vitest'
import { incoming, takeIn } from '../src/shared/shareIncoming.ts'
import type { Choice, Records, Shareable } from '../src/shared/shareParts.ts'
import { sentRecords } from '../src/shared/shareSent.ts'
import { newTerms } from '../src/shared/shareTerms.ts'
import { SHARE_PLANS } from '../src/exercise/sharePlans.ts'
import { emptyExerciseData, type ExerciseData } from '../src/exercise/types.ts'
import { SHARE_MEALS } from '../src/menu/shareMeals.ts'
import { emptyMenu, type MenuData } from '../src/menu/types.ts'
import { SHARE_LISTS } from '../src/planner/shareLists.ts'
import { SHARE_SCENARIOS } from '../src/retirement/shareScenarios.ts'
import { emptyRetirement, type RetirementData } from '../src/retirement/types.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const FIRST = { last: null, decide: false }
const chosenRecords = <D>(app: Shareable<D>, data: D, choice: Choice): Records => sentRecords(app, data, newTerms(choice, false), null, null)
const at = (day: number) => `2027-01-0${day}T00:00:00.000Z`
const R = { updatedAt: at(1) }
/** The names of everything sent with these ticked, by collection, leaving out empty ones. */
function sent<D>(app: Shareable<D>, data: D, keys: string[], all = false): Record<string, string[]> {
  return Object.fromEntries(Object.entries(chosenRecords(app, data, { all, keys })).filter(([, r]) => r.length > 0).map(([name, r]) => [name, r.map((x) => x.id)]))
}

describe('sharing parts of each app', () => {
  it('menu: a meal alone, or the week with its meals, extras and shops; preferences only when ticked', () => {
    const data = { ...emptyMenu(), meals: [{ id: 'tacos', name: 'Tacos', ingredients: [], ...R }, { id: 'soup', name: 'Soup', ingredients: [], ...R }],
      weeks: [{ id: 'this-week', start: '2027-01-01', mealIds: ['tacos'], bestBefore: {}, byHand: false, extras: ['milk'], ...R }], extras: [{ id: 'milk', ...R }, { id: 'candles', ...R }], shops: [{ id: 'shop', ...R }], prefs: [{ id: 'prefs', ...R }] } as unknown as MenuData
    expect(sent(SHARE_MEALS, data, ['soup'])).toEqual({ meals: ['soup'] })
    expect(sent(SHARE_MEALS, data, ['week'])).toEqual({ meals: ['tacos'], weeks: ['this-week'], extras: ['milk'], shops: ['shop'] })
    expect(sent(SHARE_MEALS, data, [], true).prefs).toBeUndefined()
    const frozen = { ...data, freezer: [{ id: 'muffins', toMake: true, ...R }, { id: 'crumble', ...R }] } as unknown as MenuData
    expect(sent(SHARE_MEALS, frozen, ['week']).freezer).toBeUndefined()
    expect(sent(SHARE_MEALS, frozen, ['freezer'])).toEqual({ freezer: ['muffins', 'crumble'] })
    expect(sent(SHARE_MEALS, frozen, ['soup'])).toEqual({ meals: ['soup'] })
    expect(sent(SHARE_MEALS, data, ['prefs'])).toEqual({ prefs: ['prefs'] })
    expect(takeIn(SHARE_MEALS, emptyMenu(), incoming(SHARE_MEALS, emptyMenu(), chosenRecords(SHARE_MEALS, data, { all: false, keys: ['soup'] }), { all: false, keys: [] }, FIRST))).toEqual({ ...emptyMenu(), meals: [data.meals[1]] })
  })
  it('retirement: a scenario alone; the defaults only when ticked', () => {
    const data = { ...emptyRetirement(), scenarios: [{ id: 'a', name: 'A', inputs: {}, ...R }, { id: 'b', name: 'B', inputs: {}, ...R }], defaults: [{ id: 'defaults', ...R }] } as unknown as RetirementData
    expect(sent(SHARE_SCENARIOS, data, ['a'])).toEqual({ scenarios: ['a'] })
    expect(sent(SHARE_SCENARIOS, data, [], true)).toEqual({ scenarios: ['a', 'b'] })
  })
  it('exercise: a plan with its exercises and types, never the log, and not whether it is in use', () => {
    const plan = (id: string, exerciseId: string) => ({ id, name: id, active: true, prompt: 'my knee', items: [{ id: 'i', day: 'mon', exerciseId, sets: 1, target: {} }], ...R })
    const data = { ...emptyExerciseData(), types: [{ id: 'legs', ...R }, { id: 'arms', ...R }], exercises: [{ id: 'squat', typeId: 'legs', name: 'Squat', howTo: '', notes: 'sore', ...R }, { id: 'curl', typeId: 'arms', name: 'Curl', howTo: '', ...R }],
      plans: [plan('knees', 'squat'), plan('guns', 'curl')], logs: [{ id: 'l', exerciseId: 'squat', date: '2027-01-01', sets: [{}], ...R }] } as unknown as ExerciseData
    expect(sent(SHARE_PLANS, data, ['knees'])).toEqual({ types: ['legs'], exercises: ['squat'], plans: ['knees'] })
    const out = chosenRecords(SHARE_PLANS, data, { all: false, keys: ['knees'] })
    expect(JSON.stringify(out)).not.toMatch(/my knee|sore|active/)
    const theirs = takeIn(SHARE_PLANS, emptyExerciseData(), incoming(SHARE_PLANS, emptyExerciseData(), out, { all: false, keys: [] }, FIRST))
    expect(theirs.plans[0].active).toBe(false)
  })
  it('planner: a list with its tasks, without work orders, files or My Day; a change coming in keeps mine', () => {
    const base = sampleData([])
    const list = { id: 'home', name: 'Home', areaId: 'area', ...R }
    const task = { ...sampleTask('paint', 'home'), ...R, myDay: '2027-01-01', attachments: [{ id: 'x' }], work: { steps: [] }, notes: 'blue', custom: { f: 'private' }, futurePrivate: 'later' }
    const data = { ...base, lists: [...base.lists, list], tasks: [task, sampleTask('other', base.lists[0].id)] } as unknown as PlannerData
    const out = chosenRecords(SHARE_LISTS, data, { all: false, keys: ['home'] })
    expect([out.lists.map((l) => l.id), out.tasks.map((t) => t.id)]).toEqual([['home'], ['paint']])
    expect(JSON.stringify(out)).not.toMatch(/myDay|attachments|work|private|areaId|future/)
    const theirs = takeIn(SHARE_LISTS, base, incoming(SHARE_LISTS, base, out, { all: false, keys: [] }, FIRST))
    expect(parseJson(exportJson(theirs)).tasks.find((t) => t.id === 'paint')).toMatchObject({ notes: 'blue', myDay: null, focusId: null })
    const back = { lists: [], tasks: [{ ...out.tasks[0], title: 'Paint it red', updatedAt: at(2) } as never] }
    const next = takeIn(SHARE_LISTS, data, incoming(SHARE_LISTS, data, back, { all: false, keys: ['home'] }, FIRST)).tasks.find((t) => t.id === 'paint')
    expect(next).toMatchObject({ title: 'Paint it red', myDay: '2027-01-01', attachments: [{ id: 'x' }], custom: { f: 'private' }, futurePrivate: 'later' })
  })
  it('planner: changing only what stays mine neither replaces their newer title nor counts as a change', () => {
    const data = { ...sampleData([]), lists: [{ id: 'home', name: 'Home', areaId: null, ...R }], tasks: [{ ...sampleTask('paint', 'home'), ...R }] } as PlannerData
    const terms = newTerms({ all: false, keys: ['home'] }, false)
    const last = sentRecords(SHARE_LISTS, data, terms, null, null)
    const reminded = { ...data, tasks: [{ ...data.tasks[0], remind: '2027-01-09T09:00', updatedAt: at(5) }] }
    expect(sentRecords(SHARE_LISTS, reminded, terms, last, null)).toEqual(last)
    const theirs = { lists: last.lists, tasks: [{ ...last.tasks[0], title: 'Paint it red', updatedAt: at(3) } as never] }
    const next = takeIn(SHARE_LISTS, reminded, incoming(SHARE_LISTS, reminded, theirs, terms.choice, { last, decide: false }))
    expect(next.tasks[0]).toMatchObject({ title: 'Paint it red', remind: '2027-01-09T09:00' })
    expect(next.tasks[0].updatedAt > at(5)).toBe(true)
  })
})
