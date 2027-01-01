import { readFileSync, existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkSchema } from './schema-check.ts'
import { exportJson as exportMenu, parseJson as parseMenu } from '../src/menu/transfer.ts'
import { exportJson as exportExercise } from '../src/exercise/transfer.ts'
import { exportJson as exportTrip } from '../src/trip/transfer.ts'
import { exportJson as exportPlanner } from '../src/planner/transfer.ts'
import { emptyData } from '../src/planner/lists.ts'
import { addTask } from '../src/planner/tasks.ts'
import { addField } from '../src/planner/customFields.ts'
import { startWork } from '../src/planner/startWork.ts'
import { setCoding } from '../src/planner/codingSetting.ts'
import { setAgents } from '../src/planner/agentSettings.ts'
import { exportJson as exportRetirement } from '../src/retirement/transfer.ts'
import { sampleData, NOW, STAMP } from './exercise-fixtures.ts'
import type { MenuData } from '../src/menu/types.ts'
import type { TripData } from '../src/trip/types.ts'
import type { PlannerData, Task } from '../src/planner/types.ts'

/** The schemas the site serves at /apps/schemas/<app>.schema.json, for AI assistants and other apps. */
const schema = (app: string) => JSON.parse(readFileSync(`public/schemas/${app}.schema.json`, 'utf8')) as Record<string, unknown>

const menu: MenuData = {
  version: 1,
  meals: [{ id: 'm1', name: 'Fish tacos', updatedAt: STAMP, favourite: true, ingredients: [{ id: 'i1', name: 'Fish', amount: '500 g', shop: 'Woolworths', aisle: 'fish' }] }],
  weeks: [{ id: 'this-week', updatedAt: STAMP, start: '2027-01-04', mealIds: ['m1'], bestBefore: { i1: '2027-01-06' }, byHand: false , changed: { 'have:lime': STAMP } }],
  prefs: [{ id: 'household', updatedAt: STAMP, avoid: ['coriander'], allergies: [], level: 'normal' }],
  likes: [{ id: 'household', updatedAt: STAMP, text: 'Low carb; one protein and 3 veg' }],
  shops: [{ id: 's1', updatedAt: STAMP, name: 'Woolworths', order: 0 }, { id: 's2', updatedAt: STAMP, name: 'IGA', order: 1, deleted: true }],
}

const trip: TripData = {
  version: 1,
  trips: [{ id: 't1', name: 'April trip', start: '2027-04-01', end: '2027-04-10', updatedAt: STAMP }],
  bookings: [{ id: 'b1', tripId: 't1', type: 'stay', title: 'Hotel', date: '2027-04-01', time: '15:00', place: 'Rome', ref: 'ABC1', notes: '', booked: true, updatedAt: STAMP }],
  todos: [{ id: 'd1', tripId: 't1', title: 'Pack', done: false, updatedAt: STAMP }],
}

describe('the published import and export schemas', () => {
  it('schemas-served: each app has a schema in public/schemas, so the site serves it', () => {
    for (const app of ['planner', 'trip', 'menu', 'exercise', 'retirement']) expect(existsSync(`public/schemas/${app}.schema.json`)).toBe(true)
  })

  it('menu-meals-each-day: breakfasts, lunches and what is planned fit the schema', () => {
    const slots = { ...menu, planned: [{ id: 'household', updatedAt: STAMP, slots: ['lunch', 'dinner'] }], meals: [{ ...menu.meals[0], slots: ['lunch'] }],
      weeks: [{ ...menu.weeks[0], lunchIds: ['m1', 'm1'], breakfastIds: ['m1'] }] }
    expect(checkSchema(schema('menu'), JSON.parse(exportMenu(parseMenu(JSON.stringify(slots)))))).toEqual([])
    expect(checkSchema(schema('menu'), { ...slots, planned: [{ ...slots.planned[0], slots: ['snack'] }] })).not.toEqual([])
  })
  it('menu-export-fits: a fresh Menu planner export fits its schema', () => {
    expect(checkSchema(schema('menu'), JSON.parse(exportMenu(menu)))).toEqual([])
  })

  it('exercise-export-fits: a fresh Exercise planner export fits its schema', () => {
    expect(checkSchema(schema('exercise'), JSON.parse(exportExercise(sampleData())))).toEqual([])
  })

  it('retirement-export-fits: a fresh Retirement planner export fits its schema, and a wrong one does not', () => {
    const inputs = { age: 40, retireAge: 60, savings: 1, superSavings: 0, stages: [{ spending: 60_000, toAge: null }], stretch: 0, stretchToAge: null, house: null, workSpending: null, savingsRate: 4.5, superGrowth: 6, inflation: 2.5, lastAge: 95, superRate: 12, incomes: [], partner: null, agePension: 'homeowner' as const }
    const scenario = { id: 'b1', name: 'Stop at 60', updatedAt: STAMP, inputs }
    const file = JSON.parse(exportRetirement({ version: 1, defaults: [{ id: 'defaults', updatedAt: STAMP, savingsRate: 5, superGrowth: 6, inflation: 3 }], scenarios: [scenario, { ...scenario, id: 'b2', deleted: true, inputs: { ...inputs, workSpending: 5, partner: { age: 38, retireAge: 60, superSavings: 1, savings: 2, incomes: [{ name: 'Shop', pay: 3 }] } } }] }))
    expect(checkSchema(schema('retirement'), file)).toEqual([])
    expect(checkSchema(schema('retirement'), { ...file, scenarios: [{ ...scenario, inputs: { ...inputs, inflation: 16 } }] })).toHaveLength(1)
  })

  it('trip-export-fits: a fresh Trip planner export fits its schema', () => {
    expect(checkSchema(schema('trip'), JSON.parse(exportTrip(trip)))).toEqual([])
  })

  it('planner-export-fits: a fresh Planner export fits its schema', () => {
    expect(checkSchema(schema('planner'), JSON.parse(exportPlanner(emptyData(NOW))))).toEqual([])
  })

  it('planner-custom-repeat-fits: a custom repeat fits the Planner schema, and a wrong one does not', () => {
    const withRule = (repeatRule: unknown) => {
      const data = JSON.parse(exportPlanner(addTask(emptyData(NOW), 'tasks', 'Bins', 't1', NOW))) as { tasks: Record<string, unknown>[] }
      Object.assign(data.tasks[0], { repeat: 'custom', repeatRule })
      return checkSchema(schema('planner'), data)
    }
    expect(withRule({ every: 2, unit: 'weeks', days: [1, 3] })).toEqual([])
    expect(withRule({ every: 2, unit: 'hours' })).not.toEqual([])
  })

  it('planner-work-order-fits ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"): a work order and Ben\'s decisions fit the Planner schema, and a wrong one does not', () => {
    const withWork = (extra: Record<string, unknown>) => {
      const data = JSON.parse(exportPlanner(addTask(emptyData(NOW), 'tasks', 'Agents page', 't1', NOW))) as { tasks: Record<string, unknown>[] }
      Object.assign(data.tasks[0], extra)
      return checkSchema(schema('planner'), data)
    }
    const at = NOW.toISOString()
    const work = { roles: { build: 'qwen' }, steps: [{ role: 'build', agent: 'qwen', attempts: 1, minutes: 3, result: 'passed', at }], checks: [{ name: 'tsc', passed: true, at }],
      cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 3 }, documents: [{ type: 'build review', round: 1, body: 'Fine', submittedAt: at, by: 'gemini' }] }
    const decisions = [{ documentType: 'build review', round: 1, answer: 'send back', fingerprint: 'abc', at, comments: [{ line: 1, text: 'Fine', comment: 'More' }] }]
    expect(withWork({ work, decisions })).toEqual([])
    expect(withWork({ decisions: [{ ...decisions[0], answer: 'maybe' }] })).not.toEqual([])
  })

  it('checker-bites: a wrong version and an unknown field are both caught', () => {
    const bad = { ...JSON.parse(exportMenu(menu)), version: 2, extra: true }
    expect(checkSchema(schema('menu'), bad)).toEqual(['version: is not 1', '(top): unknown field extra'])
  })
  it('optional-fields-fit: the optional fields each person can show or hide fit the schemas', () => {
    const withMeal = { ...menu, meals: [{ ...menu.meals[0], recipe: 'Cook the fish.', serves: 4, minutes: 30, tags: ['quick'] }] }
    expect(checkSchema(schema('menu'), JSON.parse(exportMenu(withMeal)))).toEqual([])
    const data = sampleData()
    data.exercises[0] = { ...data.exercises[0], equipment: 'a chair', muscles: ['legs'], videoUrl: 'https://example.test/v', notes: 'Slow.' }
    data.exercises[1] = { ...data.exercises[1], links: [{ name: 'How to', url: 'https://example.test/a' }, { url: 'http://example.test/b' }] }
    data.plans[0] = { ...data.plans[0], goal: 'stronger knees', start: '2027-01-04', prompt: 'Three sessions a week.' }
    data.logs[0] = { ...data.logs[0], effort: 7, notes: 'Good.' }
    expect(checkSchema(schema('exercise'), JSON.parse(exportExercise(data)))).toEqual([])
    expect(checkSchema(schema('exercise'), { ...JSON.parse(exportExercise(data)), logs: [{ ...data.logs[0], effort: 11 }] })).toEqual(['logs[0].effort: above 10'])
  })
  it('saved-weeks-fit: a saved week fits the Menu planner schema', () => {
    const saved = { id: 'sw', updatedAt: STAMP, name: 'Easy week', mealIds: ['m1'], lunchIds: ['m1'] }
    expect(checkSchema(schema('menu'), { ...menu, savedWeeks: [saved] })).toEqual([])
    expect(checkSchema(schema('menu'), { ...menu, savedWeeks: [{ ...saved, name: 5 }] })).not.toEqual([])
  })
  it('freezer-fits: snacks and desserts for the freezer fit the Menu planner schema', () => {
    const item = { id: 'f', updatedAt: '2027-01-01T00:00:00.000Z', name: 'Muffins', kind: 'snack', ingredients: [], recipe: 'Bake.', makes: 12, low: 2, months: 3, batches: [{ made: '2027-01-01', left: 12 }], toMake: true }
    const text = JSON.stringify({ ...menu, freezer: [item] })
    expect(checkSchema(schema('menu'), JSON.parse(exportMenu(parseMenu(text))))).toEqual([])
    expect(checkSchema(schema('menu'), { ...menu, freezer: [{ ...item, kind: 'dinner' }] })).not.toEqual([])
  })
  it('saved-pages-fit: kept Gemini pages fit the Menu planner and Exercise planner schemas', () => {
    const page = { id: 'pg1', updatedAt: STAMP, name: 'My chart', html: '<html></html>', savedOn: '2027-01-03' }
    expect(checkSchema(schema('menu'), { ...JSON.parse(exportMenu(menu)), pages: [page, { ...page, id: 'pg2', deleted: true }] })).toEqual([])
    expect(checkSchema(schema('exercise'), { ...JSON.parse(exportExercise(sampleData())), pages: [page] })).toEqual([])
    expect(checkSchema(schema('menu'), { ...JSON.parse(exportMenu(menu)), pages: [{ ...page, html: 3 }] })).not.toEqual([])
  })
  it('planner-own-fields-fit: lists, tasks, areas and plans accept fields Claude or another app adds; the top level does not', () => {
    const base = JSON.parse(exportPlanner(emptyData(NOW)))
    const task = {
      id: 't1', updatedAt: STAMP, listId: base.lists[0].id, title: 'Tidy', done: false, important: false, myDay: null, due: null,
      remind: null, repeat: 'none', notes: '', steps: [], priority: '', focusId: null, createdAt: STAMP, completedAt: null, claudeNote: 'mine',
    }
    const area = { id: 'a1', updatedAt: STAMP, name: 'Home', colour: 'green' }
    const plan = { id: 'f1', updatedAt: STAMP, name: 'Sprint', goal: '', start: '2027-01-04', end: '2027-01-15', finished: false, owner: 'Claude' }
    const data = { ...base, lists: [{ ...base.lists[0], source: 'claude' }], tasks: [task], areas: [area], plans: [plan] }
    expect(checkSchema(schema('planner'), data)).toEqual([])
    expect(checkSchema(schema('planner'), { ...data, extra: true })).toEqual(['(top): unknown field extra'])
  })
  it('planner-custom-fields-fit: custom fields, their values and layouts that show them fit the Planner schema', () => {
    let data = addField(emptyData(NOW), 'Shop', 'choice', ['Acme'], 'f1', NOW)
    data = addTask(data, data.lists[0].id, 'Paint', 't1', NOW, { custom: { f1: 'Acme' } })
    data.settings.layouts = [{ id: 'l', name: 'Buying', fields: ['due', 'custom:f1'] }]
    const json = JSON.parse(exportPlanner(data))
    expect(checkSchema(schema('planner'), json)).toEqual([])
    json.fields[0].type = 'colour'
    json.settings.layouts[0].fields = ['nonsense']
    expect(checkSchema(schema('planner'), json).length).toBe(2)
  })
  it('planner-optional-fields-fit: list rank, task size and tokens, and a Focus plan list fit the Planner schema', () => {
    const base = emptyData(NOW)
    const list = { ...base.lists[0], rank: 2 }
    const task: Task = {
      id: 't1', updatedAt: STAMP, listId: list.id, title: 'Write the tests', done: false, important: false, myDay: null, due: null,
      remind: null, repeat: 'none', notes: '', steps: [], priority: '', focusId: 'f1', createdAt: STAMP, completedAt: null,
      rank: 1, doneWhen: 'the tests pass', estimate: 'M', tokenEstimate: 200000, tokensActual: 0,
    }
    const plan = { id: 'f1', updatedAt: STAMP, name: 'Sprint', goal: 'Ship it', start: '2027-01-04', end: '2027-01-15', finished: false, listId: list.id }
    const data: PlannerData = { ...base, lists: [list, ...base.lists.slice(1)], tasks: [task], plans: [plan, { ...plan, id: 'f2', listId: null }] }
    expect(checkSchema(schema('planner'), JSON.parse(exportPlanner(data)))).toEqual([])
    const bad = { ...JSON.parse(exportPlanner(data)), tasks: [{ ...task, estimate: 'XL', tokenEstimate: 1.5, tokensActual: -1 }] }
    expect(checkSchema(schema('planner'), bad)).toEqual([
      'tasks[0].estimate: "XL" is not one of H, M, L', 'tasks[0].tokenEstimate: is number, not integer', 'tasks[0].tokensActual: below 0',
    ])
  })
})

describe('the Planner schema and proposals', () => {
  it('planner-proposals-fit: a file with Claude\'s proposals fits the Planner schema, and a wrong one does not', async () => {
    const { addProposal } = await import('../src/planner/proposals.ts')
    let data: PlannerData = emptyData(NOW)
    data = addProposal(data, { kind: 'setting', setting: 'extras', value: true }, 'Why', 'p1', NOW)
    data = addProposal(data, { kind: 'layout', name: 'Bug', fields: ['notes'] }, '', 'p2', NOW)
    data = addProposal(data, { kind: 'search', name: 'Late', done: 'open', groups: [[{ id: 'c', field: 'due', to: '2027-01-01' }]] }, '', 'p3', NOW)
    const file = JSON.parse(exportPlanner(data)) as { proposals: { change: Record<string, unknown> }[] }
    expect(checkSchema(schema('planner'), file)).toEqual([])
    file.proposals[0].change.value = 'on'
    expect(checkSchema(schema('planner'), file)).not.toEqual([])
  })
  it('planner-gemini-proposal-fits: a proposal Gemini made is marked by "gemini", and no other name fits', async () => {
    // "Allow Gemini to alter settings"
    const { addProposal } = await import('../src/planner/proposals.ts')
    const data = addProposal(emptyData(NOW), { kind: 'setting', setting: 'extras', value: true }, 'Why', 'p1', NOW, 'gemini')
    const file = JSON.parse(exportPlanner(data)) as { proposals: { by: string }[] }
    expect(file.proposals[0].by).toBe('gemini')
    expect(checkSchema(schema('planner'), file)).toEqual([])
    file.proposals[0].by = 'someone'
    expect(checkSchema(schema('planner'), file)).not.toEqual([])
  })
})

describe('the Planner schema and task images ("Planner: show Claude\'s screenshots on a task")', () => {
  it('planner-images-fit: a task with images fits the Planner schema, and a wrong image does not', async () => {
    const { addImage } = await import('../src/planner/taskImages.ts')
    let data: PlannerData = emptyData(NOW)
    data = addTask(data, data.lists[0].id, 'Fix the menu', 't1', NOW)
    data = addImage(data, 't1', 'data:image/png;base64,AAAA', 'Before', NOW, () => 'i1')
    const file = JSON.parse(exportPlanner(data)) as { tasks: { attachments: Record<string, unknown>[] }[] }
    expect(checkSchema(schema('planner'), file)).toEqual([])
    file.tasks[0].attachments[0].caption = 3
    delete file.tasks[0].attachments[0].data
    expect(checkSchema(schema('planner'), file)).toEqual(['tasks[0].attachments[0]: missing data', 'tasks[0].attachments[0].caption: is integer, not string'])
  })
  it('planner-agents-fit ("Planner: an Agents page with who does each role, and a Claude running low switch"): the Agents settings fit the Planner schema, and a wrong one does not', () => {
    const withAgents = (agents: unknown) => {
      const data = JSON.parse(exportPlanner(emptyData(NOW))) as { settings: Record<string, unknown> }
      data.settings.agents = agents
      return checkSchema(schema('planner'), data)
    }
    const agents = { roles: { cards: ['claude', 'gemini'], build: ['qwen'], test: ['gemini'], fix: ['claude'], review: ['claude'] }, claudeRunningLow: true, paused: false, waitingLimit: 5, claudeUsageLimit: 90 }
    expect(withAgents(agents)).toEqual([])
    expect(withAgents({ ...agents, waitingLimit: 0 })).not.toEqual([])
  })
  it('planner-start-work-fit ("Planner: start work on a task or a Focus plan from Planner"): a work order written by Start work fits the Planner schema, and a startedAt that is not a time does not', () => {
    const started = startWork(addTask(emptyData(NOW), 'tasks', 'Add the Agents page', 't1', NOW), ['t1'], NOW)
    const file = JSON.parse(exportPlanner(started)) as { tasks: { work: Record<string, unknown> }[] }
    expect(file.tasks[0].work.startedAt).toBe(NOW.toISOString())
    expect(checkSchema(schema('planner'), file)).toEqual([])
    file.tasks[0].work.triedAgainAt = NOW.toISOString()
    expect(checkSchema(schema('planner'), file)).toEqual([])
    file.tasks[0].work.startedAt = 3
    expect(checkSchema(schema('planner'), file)).not.toEqual([])
  })
  it('planner-coding-fit ("Planner: a setting that turns on coding with AI"): the Coding with AI switch fits the Planner schema, and one that is not true or false does not', () => {
    const file = JSON.parse(exportPlanner(setCoding(emptyData(NOW), true, NOW))) as { settings: Record<string, unknown> }
    expect(file.settings.codingWithAi).toBe(true)
    expect(checkSchema(schema('planner'), file)).toEqual([])
    file.settings.codingWithAi = 'yes'
    expect(checkSchema(schema('planner'), file)).not.toEqual([])
  })
  it('planner-qwen-tokens-fit ("Planner: show Qwen\'s tokens on a work order"): Qwen\'s tokens on a step and in the cost, and Claude\'s usage limit, fit the Planner schema; a monthly cap no longer does', () => {
    const started = setAgents(startWork(addTask(emptyData(NOW), 'tasks', 'Add the Agents page', 't1', NOW), ['t1'], NOW), { claudeUsageLimit: 90 }, NOW)
    const file = JSON.parse(exportPlanner(started)) as { settings: { agents: Record<string, unknown> }; tasks: { work: { steps: unknown[]; cost: Record<string, unknown> } }[] }
    file.tasks[0].work.steps = [{ role: 'build', agent: 'qwen', attempts: 1, minutes: 3, result: 'passed', at: NOW.toISOString(), qwenTokens: 5655 }]
    file.tasks[0].work.cost.qwenTokens = 6536
    expect(checkSchema(schema('planner'), file)).toEqual([])
    file.settings.agents.claudeMonthlyCap = 9000
    expect(checkSchema(schema('planner'), file)).not.toEqual([])
  })
})
