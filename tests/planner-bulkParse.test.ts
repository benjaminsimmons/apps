import { describe, expect, it } from 'vitest'
import { parseBulk } from '../src/planner/bulkParse.ts'
import { BULK_UNREADABLE, MAX_BULK } from '../src/planner/bulkTypes.ts'
import { sampleData } from './planner-fixtures.ts'

describe('planner bulkParse', () => {
  it('json: words and a code fence around the list do not matter', () => {
    expect(parseBulk('Here:\n```json\n[{"kind":"addList","name":"Garden"}]\n```', sampleData())).toEqual([{ kind: 'addList', name: 'Garden' }])
    for (const bad of ['Sorry.', '[oops]', ']['])  expect(() => parseBulk(bad, sampleData())).toThrow(BULK_UNREADABLE)
  })
  it('keep: only the valid changes, in order, and no more than the limit', () => {
    expect(parseBulk('[null,3,{"kind":"addList","name":"A"},{"kind":"addList"},{"kind":"addList","name":"B"}]', sampleData()).map((a) => a.kind === 'addList' && a.name)).toEqual(['A', 'B'])
    const many = JSON.stringify(Array.from({ length: MAX_BULK + 5 }, (_, i) => ({ kind: 'addList', name: `L${i}` })))
    expect(parseBulk(many, sampleData())).toHaveLength(MAX_BULK)
  })
})
