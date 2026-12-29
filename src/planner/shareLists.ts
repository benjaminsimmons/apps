/** What of Planner can be ticked to share: each list, with its tasks. Work orders, attached files and what each person
 * keeps for themselves, such as My Day, never go. */
import { canRead, type Sends, type Shareable } from '../shared/shareParts.ts'
import { exportJson, parseJson } from './transfer.ts'
import type { PlannerData, PlannerList, Task } from './types.ts'
import { liveLists } from './views.ts'

export const SHARE_LISTS: Shareable<PlannerData> = {
  items: (data) => liveLists(data).map((l) => ({ key: l.id, label: l.name })),
  extras: [],
  // Everyone's Planner starts with this list.
  single: ['tasks'],
  sends: {
    lists: { name: true, colour: true, areaId: false, rank: false, layoutId: false, sort: false, sortReverse: false, show: false } satisfies Sends<PlannerList>,
    tasks: {
      listId: true, title: true, done: true, important: true, due: true, repeat: true, repeatRule: true, notes: true, steps: true, priority: true, createdAt: true, completedAt: true, rank: true, doneWhen: true, estimate: true,
      myDay: false, focusId: false, remind: false, importantRank: false, layoutId: false, custom: false, waiting: false, attachments: false, work: false, decisions: false,
      specCards: false, branch: false, releaseNote: false, tokenEstimate: false, tokensActual: false,
    } satisfies Sends<Task>,
  },
  fresh: { lists: { areaId: null }, tasks: { myDay: null, focusId: null, remind: null } },
  keysOf: (collection, record) => [collection === 'lists' ? record.id : (record as Task).listId],
  words: {
    lists: { one: 'list', fields: { name: 'Name', colour: 'Colour' } },
    tasks: { one: 'task', fields: { title: 'Title', done: 'Done', important: 'Important', due: 'Due', repeat: 'Repeats', repeatRule: 'Repeats', notes: 'Notes', steps: 'Steps', priority: 'Priority', listId: 'List', doneWhen: 'Done when', estimate: 'Size' } },
  },
  merging: { whole: ['repeatRule'] },
  readable: canRead(parseJson, exportJson),
  toRecords: (d) => ({ lists: d.lists, tasks: d.tasks }),
  withRecords: (d, r) => ({ ...d, lists: r.lists as PlannerList[], tasks: r.tasks as Task[] }),
}
