import { describe, expect, it } from 'vitest'
import { draftChanges, startDraft } from '../src/planner/detailDraft.ts'
import { sampleTask } from './planner-fixtures.ts'

describe('planner detailDraft', () => {
  it('start: dates and choices that are not set start empty', () => {
    expect(startDraft(sampleTask('t', 'shop'))).toMatchObject({ due: '', remind: '', doneWhen: '', focusId: '', estimate: '', tokens: '', rule: { every: 1, unit: 'weeks', days: [] } })
    expect(startDraft(sampleTask('t', 'shop', { due: '2027-03-04', focusId: 'p' }))).toMatchObject({ due: '2027-03-04', focusId: 'p', layoutId: '' })
    expect(draftChanges(startDraft(sampleTask('t', 'shop', { layoutId: 'check' })), false).layoutId).toBe('check')
  })
  it('changes: empty dates become null, and the extra fields are there only with extras on', () => {
    const draft = startDraft(sampleTask('t', 'shop', { title: 'Milk' }))
    expect(draftChanges(draft, false)).toEqual({ title: 'Milk', listId: 'shop', due: null, remind: null, repeat: 'none', notes: '', doneWhen: '', waiting: null, layoutId: null })
    expect(draftChanges(draft, true)).toMatchObject({ priority: '', focusId: null, estimate: null, tokenEstimate: '', tokensActual: '' })
  })
  it('custom: the repeat rule is saved only for a custom repeat', () => {
    const draft = { ...startDraft(sampleTask('t', 'shop')), repeat: 'custom' as const }
    expect(draftChanges(draft, false).repeatRule).toEqual({ every: 1, unit: 'weeks', days: [] })
    expect('repeatRule' in draftChanges({ ...draft, repeat: 'daily' }, false)).toBe(false)
  })
  it('code: the spec cards and branch start as saved and are saved only with extras on', () => {
    // "Planner: link a task's spec cards and branch"
    const draft = startDraft(sampleTask('t', 'shop', { specCards: 'a\nb', branch: 'x' }))
    expect(draft).toMatchObject({ specCards: 'a\nb', branch: 'x' })
    expect(startDraft(sampleTask('t', 'shop'))).toMatchObject({ specCards: '', branch: '' })
    expect(draftChanges(draft, true)).toMatchObject({ specCards: 'a\nb', branch: 'x' })
    expect('branch' in draftChanges(draft, false)).toBe(false)
  })
})
