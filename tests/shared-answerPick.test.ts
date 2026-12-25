import { describe, expect, it } from 'vitest'
import { answerChanges, pickAnswer } from '../src/shared/answerPick.ts'

const current = {
  version: 1,
  trips: [{ id: 't1', name: 'Hobart', start: '2027-02-01', updatedAt: '2027-01-01T00:00:00.000Z' }],
  todos: [{ id: 'd1', title: 'Pack', done: false, updatedAt: '2027-01-01T00:00:00.000Z' }],
}
const answer = JSON.stringify({
  version: 1,
  trips: [{ start: '2027-02-01', name: 'Hobart', id: 't1', updatedAt: '2027-03-03T00:00:00.000Z' }],
  todos: [{ id: 'd1', title: 'Pack', done: true }, { id: 'd2', title: 'Book a car', done: false }],
  logs: [{ id: 'l1', date: '2027-01-05' }, { id: 'l2' }, { notAnId: 1 }],
  pages: [{ id: 'p1', name: 'A page' }],
})

describe('answerPick', () => {
  it('changes: unchanged records are left out, whatever their updatedAt or key order', () => {
    expect(answerChanges(current, answer)).toEqual([
      { key: 'todos:d1', label: 'To-dos: Pack', isNew: false },
      { key: 'todos:d2', label: 'To-dos: Book a car', isNew: true },
      { key: 'logs:l1', label: 'Logs: 2027-01-05', isNew: true },
      { key: 'logs:l2', label: 'Logs: l2', isNew: true },
    ])
  })
  it('bad-input: not JSON or not an object gives nothing; no current makes every record new', () => {
    expect(answerChanges(current, 'not json')).toEqual([])
    expect(answerChanges(current, '[1]')).toEqual([])
    expect(answerChanges(null, JSON.stringify({ trips: [{ id: 't1', name: 'Hobart' }] }))).toEqual([{ key: 'trips:t1', label: 'Trips: Hobart', isNew: true }])
  })
  it('pick: only the ticked records stay in each list; other values and pages are kept', () => {
    expect(JSON.parse(pickAnswer(answer, ['todos:d2', 'logs:l1']))).toEqual({
      version: 1,
      trips: [],
      todos: [{ id: 'd2', title: 'Book a car', done: false }],
      logs: [{ id: 'l1', date: '2027-01-05' }],
      pages: [{ id: 'p1', name: 'A page' }],
    })
    expect(pickAnswer('not json', ['x'])).toBe('not json')
  })
})
