import { describe, expect, it } from 'vitest'
import { dataActions } from '../src/planner/dataActions.ts'
import type { BulkUndo } from '../src/planner/bulkTypes.ts'
import { exportJson } from '../src/planner/transfer.ts'
import { actionRun } from './planner-action-run.ts'
import { T1, sampleData, sampleTask } from './planner-fixtures.ts'

describe('planner dataActions', () => {
  it('restore: it alone may replace a file that could not be read', () => {
    const { h, run, newId } = actionRun(sampleData(), T1)
    const a = dataActions(run, newId)
    expect(a.restore(exportJson(sampleData([sampleTask('m', 'shop')])))).toBe(true)
    expect(h.data.tasks.map((t) => t.id)).toEqual(['m'])
    expect(a.restore('nonsense')).toBe(false)
    a.importRows([])
    expect(h.replaced).toEqual([true, true, false])
  })
  it('bulk: what it did is kept and can be undone, and a change that fails keeps nothing', () => {
    const { h, run, newId } = actionRun(sampleData(), T1)
    const a = dataActions(run, newId)
    const kept: BulkUndo[] = []
    expect(a.bulk([{ kind: 'addList', name: 'Garden' }, { kind: 'addList', name: 'Garden' }], (u) => kept.push(u))).toBe(false)
    expect(kept).toEqual([])
    expect(a.bulk([{ kind: 'addList', name: 'Garden' }], (u) => kept.push(u))).toBe(true)
    expect(h.data.lists.at(-1)?.name).toBe('Garden')
    a.undoBulk(kept[0])
    expect(h.data.lists.at(-1)?.deleted).toBe(true)
  })
})
