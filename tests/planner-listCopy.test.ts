import { describe, expect, it } from 'vitest'
import { copyName, duplicateList } from '../src/planner/listCopy.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0 } from './planner-fixtures.ts'

const now = new Date('2027-03-05T10:00:00.000Z')
let n = 0
const newId = () => 'n' + (n += 1)

describe('planner list copy', () => {
  it('copy-name: the copy is named "<name> copy", then "copy 2" and on, and fits 60 characters', () => {
    expect(copyName('Shopping', ['Shopping'])).toBe('Shopping copy')
    expect(copyName('Shopping', ['Shopping', 'shopping COPY', 'Shopping copy 2'])).toBe('Shopping copy 3')
    expect(copyName('x'.repeat(60), [])).toBe('x'.repeat(55) + ' copy')
  })
  it('duplicate: the copy keeps the list settings and gets every task still to do, fresh, with steps unticked; nothing else changes', () => {
    n = 0
    const d: PlannerData = {
      ...sampleData([
        sampleTask('a', 'shop', {
          title: 'Milk', rank: 2, priority: 'high', important: true, importantRank: 1, notes: 'full cream', focusId: 'p',
          steps: [{ id: 's1', title: 'Check fridge', done: true }], custom: { cost: 3, files: 'https://drive.example/folder' },
        }),
        sampleTask('b', 'shop', { title: 'Old bread', done: true, completedAt: T0.toISOString() }),
        sampleTask('c', 'shop', { title: 'Gone', deleted: true }),
        sampleTask('d', 'tasks', { title: 'Elsewhere' }),
      ]),
      fields: [
        { id: 'cost', name: 'Cost', type: 'number', updatedAt: T0.toISOString() },
        { id: 'files', name: 'Files', type: 'attachment', updatedAt: T0.toISOString() },
      ],
    }
    d.lists = d.lists.map((l) => (l.id === 'shop' ? { ...l, areaId: 'h', layoutId: 'lay', sort: 'priority', sortReverse: true, rank: 2 } : l))
    const out = duplicateList(d, 'shop', 'copy', newId, now)
    expect(out.lists.slice(0, 2)).toEqual(d.lists)
    expect(out.lists[2]).toEqual({ id: 'copy', name: 'Shopping copy', areaId: 'h', layoutId: 'lay', sort: 'priority', sortReverse: true, updatedAt: now.toISOString() })
    expect(out.tasks.slice(0, 4)).toEqual(d.tasks)
    const milk = { ...d.tasks[0] }
    delete milk.importantRank
    expect(out.tasks.slice(4)).toEqual([{
      ...milk, id: 'n1', listId: 'copy', steps: [{ id: 'n2', title: 'Check fridge', done: false }],
      custom: { cost: 3 }, createdAt: now.toISOString(), updatedAt: now.toISOString(),
    }])
    expect(duplicateList(d, 'nope', 'copy', newId, now)).toBe(d)
  })
})
