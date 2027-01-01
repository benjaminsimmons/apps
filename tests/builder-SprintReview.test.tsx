// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { FocusPlan, PlannerData } from '../src/planner/types.ts'
import { SprintReview } from '../src/builder/SprintReview.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const at = '2027-03-01T00:00:00.000Z'
const plan = (extra: Partial<FocusPlan> = {}): FocusPlan => ({ id: 'p1', name: 'Spring clean', goal: 'Clear the garage', start: '2027-03-01', end: '2027-03-14', finished: true, carried: ['open'], sprint: true, updatedAt: at, ...extra })
const data = (p: FocusPlan = plan()): PlannerData => {
  const d = sampleData([
    sampleTask('boxes', 'shop', { title: 'Buy boxes', focusId: 'p1', done: true, completedAt: '2027-03-09T09:00:00.000Z' }),
    sampleTask('shed', 'tasks', { title: 'Sort shed', focusId: 'p1', done: true, completedAt: '2027-03-05T09:00:00.000Z', releaseNote: 'The shed has shelves now.' }),
    sampleTask('open', 'tasks', { title: 'Paint fence', releaseNote: 'Half the fence is painted.' }),
  ])
  d.settings = { extras: true }
  d.plans = [p]
  return d
}
const stillOpen = (): PlannerData => {
  const d = data(plan({ finished: false, carried: undefined }))
  d.tasks = d.tasks.map((t) => (t.id === 'open' ? { ...t, focusId: 'p1' } : t))
  return d
}
const show = (d: PlannerData, extra = {}) => render(<SprintReview data={d} planId="p1" onReleaseNote={vi.fn(() => true)} onReopen={vi.fn()} {...extra} />)

describe('SprintReview', () => {
  it('missing: nothing for a sprint that is gone', () => {
    expect(render(<SprintReview data={data()} planId="gone" onReleaseNote={vi.fn(() => true)} onReopen={vi.fn()} />).container.innerHTML).toBe('')
  })
  it('open: what is done so far and still to do, each with its count, and no Reopen', () => {
    const { container } = show(stillOpen())
    expect(container.querySelector('p.totals')?.textContent).toBe('Mon 1 Mar to Sun 14 Mar')
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Done so far (2)', 'Still to do (1)'])
    expect(within(screen.getByRole('list', { name: 'Still to do (1)' })).getByRole('link', { name: 'Paint fence' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Reopen/ })).toBeNull()
  })
  it('done-list: each done task, earliest first, with a link, its list and its release note', () => {
    show(data())
    const items = within(screen.getByRole('list', { name: 'Done (2)' })).getAllByRole('listitem')
    expect(items.map((i) => i.querySelector('a')?.textContent)).toEqual(['Sort shed', 'Buy boxes'])
    expect(within(items[0]).getByRole('link', { name: 'Sort shed' }).getAttribute('href')).toBe('#/builder/list/tasks?task=shed')
    expect(items[0].querySelector('span.list')?.textContent).toBe(' · Tasks')
    expect(items[0].querySelector('p.note')?.textContent).toBe('The shed has shelves now.')
    expect(items[1].querySelector('p.note.none')?.textContent).toBe('No release note.')
  })
  it('finished: says so, lists what carried over, and can be opened again', async () => {
    const onReopen = vi.fn()
    const { container } = show(data(), { onReopen })
    expect(container.querySelector('p.totals')?.textContent).toBe('Mon 1 Mar to Sun 14 Mar · Finished')
    const left = screen.getByRole('list', { name: 'Carried over (1)' })
    expect(within(left).getByRole('link', { name: 'Paint fence' })).toBeTruthy()
    expect(left.querySelector('p.note')?.textContent).toBe('Half the fence is painted.')
    await userEvent.click(screen.getByRole('button', { name: 'Reopen this sprint: Spring clean' }))
    expect(onReopen).toHaveBeenCalledWith('p1')
  })
  it('empty: nothing done, nothing left, and a sprint from before the carried-over note each say so', () => {
    const none = stillOpen()
    none.tasks = []
    const { unmount } = show(none)
    expect(screen.getByText('No task in this sprint is done.')).toBeTruthy()
    expect(screen.getByText('Everything in this sprint is done.')).toBeTruthy()
    unmount()
    const clean = show(data(plan({ carried: [] })))
    expect(screen.getByText('Nothing carried over.')).toBeTruthy()
    clean.unmount()
    show(data(plan({ carried: undefined })))
    expect(screen.getByRole('heading', { name: 'Carried over' })).toBeTruthy()
    expect(screen.getByText('This sprint was finished before Planner noted what carried over, so its unfinished tasks are not listed.')).toBeTruthy()
  })
  it('release-notes: every task has a form that saves its note', async () => {
    const onReleaseNote = vi.fn(() => true)
    show(data(), { onReleaseNote })
    expect(screen.getAllByRole('button', { name: /^Save release note: / })).toHaveLength(3)
    const box = screen.getByLabelText('Release note: Sort shed')
    await userEvent.clear(box)
    await userEvent.type(box, 'Shelves are up.')
    await userEvent.click(screen.getByRole('button', { name: 'Save release note: Sort shed' }))
    expect(onReleaseNote).toHaveBeenCalledWith('shed', 'Shelves are up.')
  })
  it('others: the other finished sprints, latest first, and never a Focus plan', () => {
    const d = stillOpen()
    d.plans.push(plan({ id: 'o1', name: 'Older', end: '2027-01-10' }), plan({ id: 'o2', name: 'Newer', end: '2027-02-10' }), plan({ id: 'f', name: 'Holiday', sprint: undefined, carried: [] }))
    show(d)
    const links = within(screen.getByText('Finished sprints').closest('details') as HTMLElement).getAllByRole('link', { hidden: true })
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['Newer', '#/builder/sprints/o2'], ['Older', '#/builder/sprints/o1']])
  })
})
