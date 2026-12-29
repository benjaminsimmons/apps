// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SummaryView } from '../src/planner/SummaryView.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const data = () => {
  const d = sampleData([
    sampleTask('a', 'tasks', { title: 'Run', due: '2027-03-02' }),
    sampleTask('b', 'shop', { title: 'Milk', due: '2027-03-02', done: true }),
    sampleTask('x', 'shop', { title: 'Picked by hand', myDay: '2027-03-02', due: '2027-03-03' }),
    sampleTask('c', 'shop', { title: 'Bread', due: '2027-02-27', focusId: 'p1' }),
  ])
  d.plans = [{ id: 'p1', name: 'Week', goal: '', start: '2027-03-01', end: '2027-03-07', finished: false, updatedAt: '2027-03-01T00:00:00.000Z' }]
  return d
}
const items = (heading: string) => {
  const h = screen.getByRole('heading', { level: 2, name: heading })
  const next = h.nextElementSibling
  return next?.tagName === 'UL' ? Array.from(next.querySelectorAll('li')).map((li) => li.textContent) : [next?.textContent]
}

describe('SummaryView', () => {
  it('heading', () => {
    render(<SummaryView data={data()} today="2027-03-02" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Summary' }).id).toBe('view-title')
    expect(screen.getByText('Today is Tue 2 Mar 2027.')).toBeTruthy()
  })
  it('custom-fields: each with its type, its options and how many open tasks use it', () => {
    const d = data()
    const at = '2027-03-01T00:00:00.000Z'
    const { unmount } = render(<SummaryView data={d} today="2027-03-02" />)
    expect(screen.queryByRole('heading', { name: 'Custom fields' })).toBeNull()
    unmount()
    d.fields = [{ id: 's', name: 'Shop', type: 'choice', options: ['Acme', 'Coles'], updatedAt: at }, { id: 'c', name: 'Cost', type: 'number', updatedAt: at }]
    d.tasks[0].custom = { s: 'Acme' }
    d.tasks[1].custom = { s: 'Acme' }
    render(<SummaryView data={d} today="2027-03-02" />)
    expect(items('Custom fields')).toEqual(['Shop (Drop-down: Acme, Coles): filled in for 1 task to do', 'Cost (Number): filled in for 0 tasks to do'])
  })
  it('my-day', () => {
    const { unmount } = render(<SummaryView data={data()} today="2027-03-02" />)
    expect(items('My Day')).toEqual(['Run', 'Milk'])
    unmount()
    render(<SummaryView data={sampleData()} today="2027-03-02" />)
    expect(items('My Day')).toEqual(['Nothing in My Day.'])
  })
  it('overdue', () => {
    const { unmount } = render(<SummaryView data={data()} today="2027-03-02" />)
    expect(items('Overdue')).toEqual(['Bread, due 27 Feb 2027, in Shopping'])
    unmount()
    render(<SummaryView data={sampleData()} today="2027-03-02" />)
    expect(items('Overdue')).toEqual(['Nothing overdue.'])
  })
  it('lists-skip-archived', () => {
    const d = data()
    d.settings = { ...d.settings, extras: true }
    d.areas = [{ id: 'gone', name: 'Archive', archived: true, updatedAt: '2027-01-01T00:00:00.000Z' }]
    d.lists = d.lists.map((l) => l.id === 'shop' ? { ...l, areaId: 'gone' } : l)
    render(<SummaryView data={d} today="2027-03-02" />)
    expect(items('Lists').some((t) => String(t).startsWith('Shopping'))).toBe(false)
  })
  it('lists', () => {
    render(<SummaryView data={data()} today="2027-03-02" />)
    expect(items('Lists')).toEqual(['Tasks: 1 to do', 'Shopping: 2 to do'])
  })
  it('focus', () => {
    const { unmount } = render(<SummaryView data={data()} today="2027-03-02" />)
    expect(screen.queryByRole('heading', { name: 'Focus plans' })).toBeNull()
    unmount()
    const d = data()
    d.settings = { extras: true }
    d.plans.push({ id: 'p2', name: 'Shop run', goal: '', start: '2027-03-01', end: '2027-03-04', finished: false, updatedAt: '2027-03-01T00:00:00.000Z' })
    d.plans.push({ id: 'p3', name: 'Done one', goal: '', start: '2027-02-01', end: '2027-02-04', finished: true, updatedAt: '2027-03-01T00:00:00.000Z' })
    render(<SummaryView data={d} today="2027-03-02" />)
    expect(items('Focus plans')).toEqual(['Week: 0 of 1 done, ends 7 Mar 2027.', 'Shop run: 0 of 0 done, ends 4 Mar 2027.'])
  })
})
