import { describe, expect, it } from 'vitest'
import { acceptProposal, addProposal, describeProposal, dismissProposal, liveProposals, MAX_PROPOSALS, proposedBy } from '../src/planner/proposals.ts'
import { addLayout } from '../src/planner/layouts.ts'
import { addSearch } from '../src/planner/query.ts'
import { mergeData, parseJson, exportJson } from '../src/planner/transfer.ts'
import { PlannerError } from '../src/planner/lists.ts'
import { sampleData } from './planner-fixtures.ts'

// "Let Claude propose a change to settings, layouts or saved searches, which you accept in the app"
const NOW = new Date('2027-01-04T09:00:00.000Z')
const LATER = new Date('2027-01-04T10:00:00.000Z')
let n = 0
const newId = () => `new-${++n}`

describe('proposals', () => {
  it('propose: a proposal is saved with its reason, and changes nothing else until accepted', () => {
    const data = sampleData()
    const next = addProposal(data, { kind: 'setting', setting: 'extras', value: true }, 'You asked for Focus plans.', 'p1', NOW)
    expect(liveProposals(next).map((p) => [p.id, p.why, p.updatedAt])).toEqual([['p1', 'You asked for Focus plans.', NOW.toISOString()]])
    expect(next.settings).toEqual(data.settings)
    expect({ ...next, proposals: undefined }).toEqual({ ...data, proposals: undefined })
  })

  it('by: a proposal from Gemini says so; one from Claude carries no mark', () => {
    // "Allow Gemini to alter settings"
    const data = addProposal(sampleData(), { kind: 'setting', setting: 'extras', value: true }, '', 'c', NOW)
    const both = addProposal(data, { kind: 'setting', setting: 'moveButtons', value: true }, 'Asked for.', 'g', NOW, 'gemini')
    expect(liveProposals(both).map((p) => [p.id, p.by])).toEqual([['c', undefined], ['g', 'gemini']])
    expect(proposedBy(liveProposals(both)[0])).toBe('Claude')
    expect(proposedBy(liveProposals(both)[1])).toBe('Gemini')
    expect(parseJson(exportJson(both)).proposals?.map((p) => p.by)).toEqual([undefined, 'gemini'])
  })

  it('check: a proposal that could never be accepted is refused when it is made', () => {
    const data = sampleData()
    expect(() => addProposal(data, { kind: 'setting', setting: 'extras', value: 'yes' } as never, '', 'p', NOW)).toThrow(PlannerError)
    expect(() => addProposal(data, { kind: 'layout', name: '', fields: [] }, '', 'p', NOW)).toThrow('Give the layout a name.')
    expect(() => addProposal(data, { kind: 'layout', name: 'X', fields: [], layoutId: 'missing' }, '', 'p', NOW)).toThrow(PlannerError)
    expect(() => addProposal(data, { kind: 'search', name: 'X', done: 'open', groups: [], searchId: 'missing' }, '', 'p', NOW)).toThrow(PlannerError)
    expect(() => addProposal(data, { kind: 'nothing' } as never, '', 'p', NOW)).toThrow(PlannerError)
    let full = data
    for (let i = 0; i < MAX_PROPOSALS; i++) full = addProposal(full, { kind: 'setting', setting: 'moveButtons', value: true }, '', `p${i}`, NOW)
    expect(() => addProposal(full, { kind: 'setting', setting: 'moveButtons', value: true }, '', 'one-more', NOW)).toThrow(PlannerError)
  })

  it('describe: each proposal reads as one plain sentence', () => {
    const data = addSearch(addLayout(sampleData(), 'Checklist', 'L1'), { name: 'Due soon', done: 'open', groups: [] }, 'S1', NOW)
    const say = (change: Parameters<typeof addProposal>[1]) => describeProposal(data, { id: 'p', updatedAt: '', why: '', change })
    expect(say({ kind: 'setting', setting: 'extras', value: true })).toBe('Turn the planning extras on.')
    expect(say({ kind: 'setting', setting: 'moveButtons', value: false })).toBe('Turn the Move up and Move down buttons off.')
    expect(say({ kind: 'setting', setting: 'repo', value: 'octo-org/planner' })).toBe('Link tasks to the GitHub repository octo-org/planner.')
    expect(say({ kind: 'layout', name: 'Bug', fields: ['notes', 'due'] })).toBe('Add the task layout "Bug", showing Notes, Due date.')
    expect(say({ kind: 'layout', name: 'Checklist 2', fields: ['steps'], layoutId: 'L1' })).toBe('Change the task layout "Checklist" to "Checklist 2", showing Steps.')
    expect(say({ kind: 'search', name: 'Late', done: 'open', groups: [[{ id: 'c', field: 'due', to: '2027-01-01' }]] })).toBe('Save the search "Late", with 1 condition.')
    expect(say({ kind: 'search', name: 'Due soon', done: 'all', groups: [], searchId: 'S1' })).toBe('Change the saved search "Due soon", with no conditions.')
  })

  it('accept: accepting makes the change, as the person would, and closes the proposal', () => {
    let data = sampleData()
    data = addProposal(data, { kind: 'setting', setting: 'extras', value: true }, '', 'p1', NOW)
    data = addProposal(data, { kind: 'layout', name: 'Bug', fields: ['notes', 'due'] }, '', 'p2', NOW)
    data = addProposal(data, { kind: 'search', name: 'Late', done: 'open', groups: [[{ id: 'c', field: 'due', to: '2027-01-01' }]] }, '', 'p3', NOW)
    data = acceptProposal(data, 'p1', LATER, newId)
    expect(data.settings.extras).toBe(true)
    expect(data.settings.changed?.extras).toBe(LATER.toISOString())
    data = acceptProposal(data, 'p2', LATER, newId)
    expect(data.settings.layouts?.map((l) => [l.name, l.fields])).toEqual([['Bug', ['notes', 'due']]])
    data = acceptProposal(data, 'p3', LATER, newId)
    expect(data.searches?.map((s) => [s.name, s.done, s.groups.length])).toEqual([['Late', 'open', 1]])
    expect(liveProposals(data)).toEqual([])
    expect(data.proposals?.every((p) => p.deleted === true && p.updatedAt === LATER.toISOString())).toBe(true)
  })

  it('accept-existing: a proposal naming a layout or a saved search changes that one', () => {
    let data = addSearch(addLayout(sampleData(), 'Checklist', 'L1'), { name: 'Due soon', done: 'open', groups: [] }, 'S1', NOW)
    data = addProposal(data, { kind: 'layout', name: 'Checks', fields: ['steps'], layoutId: 'L1' }, '', 'p1', NOW)
    data = addProposal(data, { kind: 'search', name: 'Due later', done: 'all', groups: [], searchId: 'S1' }, '', 'p2', NOW)
    data = acceptProposal(acceptProposal(data, 'p1', LATER, newId), 'p2', LATER, newId)
    expect(data.settings.layouts).toEqual([{ id: 'L1', name: 'Checks', fields: ['steps'] }])
    expect(data.searches?.map((s) => [s.id, s.name, s.done])).toEqual([['S1', 'Due later', 'all']])
  })

  it('dismiss: dismissing closes the proposal and changes nothing else', () => {
    const data = addProposal(sampleData(), { kind: 'setting', setting: 'extras', value: true }, '', 'p1', NOW)
    const next = dismissProposal(data, 'p1', LATER)
    expect(next.settings.extras).toBe(false)
    expect(liveProposals(next)).toEqual([])
    expect(acceptProposal(next, 'p1', LATER, newId)).toBe(next)
  })

  it('merge: a proposal in Claude\'s copy reaches the person\'s file, and a closed one stays closed against the stale copy', () => {
    const claude = addProposal(sampleData(), { kind: 'setting', setting: 'extras', value: true }, 'Why', 'p1', NOW)
    const mine = mergeData(sampleData(), claude)
    expect(liveProposals(mine).map((p) => p.id)).toEqual(['p1'])
    const closed = dismissProposal(mine, 'p1', LATER)
    expect(liveProposals(mergeData(closed, claude))).toEqual([])
  })

  it('file: proposals are kept in the file, a bad one is left out, and a file without any still opens', () => {
    const data = addProposal(sampleData(), { kind: 'layout', name: 'Bug', fields: ['notes'] }, 'Why', 'p1', NOW)
    expect(parseJson(exportJson(data)).proposals).toEqual(data.proposals)
    const raw = JSON.parse(exportJson(data))
    raw.proposals.push({ id: 'bad', updatedAt: NOW.toISOString(), why: '', change: { kind: 'nothing' } }, { id: 'worse' })
    expect(parseJson(JSON.stringify(raw)).proposals?.map((p) => p.id)).toEqual(['p1'])
    expect(parseJson(exportJson(sampleData())).proposals).toBeUndefined()
  })
})
