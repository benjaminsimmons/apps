import type { DateString, PlannerData } from './types.ts'
import { liveLists } from './views.ts'
import { live } from '../shared/records.ts'
import { bulkFields } from './bulkTaskFields.ts'
import { taskForPrompt } from './bulkTaskPrompt.ts'
import { layouts } from './layouts.ts'
import { liveSearches } from './query.ts'

export function bulkPrompt(request: string, data: PlannerData, today: DateString): string {
  const lists = liveLists(data)
  const listIds = new Set(lists.map((l) => l.id))
  const tasks = live(data.tasks).filter((t) => listIds.has(t.listId)).map((t) => taskForPrompt(t, data))
  const plans = live(data.plans).map((p) => ({ id: p.id, name: p.name, goal: p.goal, start: p.start, end: p.end, finished: p.finished }))
  const s = data.settings
  const settings = { extras: s.extras, moveButtons: s.moveButtons === true, repo: s.repo ?? '' }
  const searches = liveSearches(data).map((x) => ({ id: x.id, name: x.name, done: x.done, groups: x.groups, ...(x.show !== undefined && { show: x.show }), ...(x.layoutId != null && { layoutId: x.layoutId }) }))
  const fields = bulkFields(data).map((f) => ({ id: f.id, name: f.name, type: f.type, ...(f.options ? { options: f.options } : {}) }))
  return [
    'You help a person change their to-do lists in the app Planner. Today is ' + today + '.',
    'Their request: ' + request.trim(),
    'Their lists, as JSON: ' + JSON.stringify(lists.map((l) => ({ id: l.id, name: l.name, area: l.areaId }))),
    'Their areas, as JSON: ' + JSON.stringify(live(data.areas).map((a) => ({ id: a.id, name: a.name }))),
    'Their Focus plans, as JSON: ' + JSON.stringify(plans),
    'Their custom fields, as JSON: ' + JSON.stringify(fields),
    'Their tasks, as JSON: ' + JSON.stringify(tasks),
    'Their settings, as JSON: ' + JSON.stringify(settings),
    'Their task layouts, as JSON: ' + JSON.stringify(layouts(data).map((l) => ({ id: l.id, name: l.name, fields: l.fields }))),
    'Their saved searches, as JSON: ' + JSON.stringify(searches),
    'Answer with only a JSON array of changes, and nothing else. Each change is one of these, using the ids above:',
    '{"kind":"addTask","list":"<list id>","title":"<title>","due":"<YYYY-MM-DD, optional>"}',
    '{"kind":"editTask","task":"<task id>","title":"<new title>","due":"<YYYY-MM-DD or null>","important":<true or false>,"done":<true or false>,"notes":"<text>","doneWhen":"<text>","waiting":"<plan, build or null>","priority":"<high, medium, low or \'\'>","focus":"<Focus plan id or null>","size":"<H, M, L or null>","remind":"<YYYY-MM-DDTHH:MM or null>","repeat":"<none, daily, weekdays, weekly, monthly or yearly>","tokenEstimate":<whole number or null>,"tokensActual":<whole number or null>,"custom":{"<custom field id>":<value or null>}}',
    '{"kind":"moveTask","task":"<task id>","list":"<list id>"}',
    '{"kind":"deleteTask","task":"<task id>"}',
    '{"kind":"addList","name":"<name>"}',
    '{"kind":"renameList","list":"<list id>","name":"<new name>"}',
    '{"kind":"setListArea","list":"<list id>","area":"<area id, or null for no area>"}',
    '{"kind":"deleteList","list":"<list id>"}',
    '{"kind":"mergeLists","from":"<list id>","into":"<list id>"}',
    '{"kind":"mergeTasks","tasks":["<task id>"],"into":"<task id>"}',
    '{"kind":"orderLists","lists":["<every list id, in the new order>"]}',
    '{"kind":"propose","why":"<one sentence>","change":<one change below>}',
    'A change to propose is one of: {"kind":"setting","setting":"extras" or "moveButtons","value":<true or false>}, {"kind":"setting","setting":"repo","value":"<owner/name, or \'\' to stop linking>"}, {"kind":"layout","name":"<name>","fields":["<list, due, remind, repeat, notes, doneWhen, priority, focus, size, tokens, code, steps or custom:<field id>>"],"layoutId":"<layout id, to change that one>"}, {"kind":"search","name":"<name>","done":"<open, done or all>","groups":[[<conditions, as in the saved searches above>]],"searchId":"<saved search id, to change that one>"}.',
    'Settings, task layouts and saved searches cannot be changed directly: propose the change, and the person accepts it in Settings. Leave out layoutId or searchId to add a new one.',
    'In an editTask, give only the fields that should change. null clears a field, as does "" for notes, doneWhen and priority. Custom field values go under the field\'s id: a choice field takes one of its options, a check field true or false. Steps cannot be changed here. The waiting field says what waits for the person: "plan" a plan to approve, "build" a build to check, or null for nothing.',
    'Make only the changes the request asks for. If nothing should change, answer [].',
  ].join('\n')
}
