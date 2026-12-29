/** What of Planner can be ticked to share: each list, with its tasks. Work orders, attached files and what each person
 * keeps for themselves, such as My Day, never go. */
import type { Shareable } from '../shared/shareParts.ts'
import type { PlannerData, PlannerList, Task } from './types.ts'
import { liveLists } from './views.ts'

export const SHARE_LISTS: Shareable<PlannerData> = {
  items: (data) => liveLists(data).map((l) => ({ key: l.id, label: l.name })),
  extras: [],
  own: {
    lists: ['areaId', 'rank', 'layoutId', 'sort', 'sortReverse', 'show'],
    tasks: ['myDay', 'focusId', 'remind', 'importantRank', 'layoutId', 'custom', 'waiting', 'attachments', 'work', 'decisions',
      'specCards', 'branch', 'releaseNote', 'tokenEstimate', 'tokensActual'],
  },
  fresh: { lists: { areaId: null }, tasks: { myDay: null, focusId: null, remind: null } },
  keysOf: (collection, record) => [collection === 'lists' ? record.id : (record as Task).listId],
  toRecords: (d) => ({ lists: d.lists, tasks: d.tasks }),
  withRecords: (d, r) => ({ ...d, lists: r.lists as PlannerList[], tasks: r.tasks as Task[] }),
}
