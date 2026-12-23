// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { FocusPlan, PlannerData } from '../src/planner/types.ts'
import { SprintReviewView } from '../src/planner/SprintReviewView.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const at = '2027-03-01T00:00:00.000Z'
const plan = (extra: Partial<FocusPlan> = {}): FocusPlan => ({ id: 'p1', name: 'Spring clean', goal: 'Clear the garage', start: '2027-03-01', end: '2027-03-14', finished: true, carried: ['open'], updatedAt: at, ...extra })
const data = (p: FocusPlan = plan()): PlannerData => {
  const d = sampleData([
    sampleTask('shed', 'tasks', { title: 'Sort shed', focusId: 'p1', done: true, completedAt: '2027-03-05T09:00:00.000Z', releaseNote: 'The shed has shelves now.' }),
    sampleTask('boxes', 'shop', { title: 'Buy boxes', focusId: 'p1', done: true, completedAt: '2027-03-09T09:00:00.000Z' }),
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

describe('SprintReviewView', () => {
  it('missing: a plan that is gone says so, with the way back', () => {
    render(<SprintReviewView data={data()} planId="gone" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Sprint review' }).id).toBe('view-title')
    expect(screen.getByText('This Focus plan no longer exists.').className).toBe('empty')
    expect(screen.getByRole('link', { name: 'Back to Focus plans' }).getAttribute('href')).toBe('#/planner/focus')
  })
  it('heading: the plan\'s name, its goal, and its dates with whether it is finished', () => {
    const { container, rerender } = render(<SprintReviewView data={data()} planId="p1" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Sprint review: Spring clean' }).id).toBe('view-title')
    expect(container.querySelector('section.sprint-review')?.getAttribute('aria-labelledby')).toBe('view-title')
    expect(screen.getByText('Goal: Clear the garage')).toBeTruthy()
    expect(screen.getByText('Mon 1 Mar to Sun 14 Mar · Finished')).toBeTruthy()
    rerender(<SprintReviewView data={data(plan({ goal: '', finished: false }))} planId="p1" />)
    expect(screen.queryByText(/^Goal:/)).toBeNull()
    expect(screen.getByText('Mon 1 Mar to Sun 14 Mar · Still open')).toBeTruthy()
  })
  it('totals: how many were done, and how many carried over or are not done yet', () => {
    const { container, rerender } = render(<SprintReviewView data={data()} planId="p1" />)
    expect(container.querySelector('p.totals')?.textContent).toBe('2 done, 1 carried over')
    rerender(<SprintReviewView data={stillOpen()} planId="p1" />)
    expect(container.querySelector('p.totals')?.textContent).toBe('2 done, 1 not done yet')
    rerender(<SprintReviewView data={data(plan({ carried: undefined }))} planId="p1" />)
    expect(container.querySelector('p.totals')?.textContent).toBe('2 done')
  })
  it('done-list: each done task, earliest first, with a link, its list and its release note', () => {
    render(<SprintReviewView data={data()} planId="p1" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Done' }).id).toBe('review-done')
    const items = within(screen.getByRole('list', { name: 'Done' })).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByRole('link', { name: 'Sort shed' }).getAttribute('href')).toBe('#/planner/list/tasks?task=shed')
    expect(items[0].querySelector('span.list')?.textContent).toBe(' · Tasks')
    expect(items[0].querySelector('p.note')?.textContent).toBe('The shed has shelves now.')
    expect(within(items[1]).getByRole('link', { name: 'Buy boxes' }).getAttribute('href')).toBe('#/planner/list/shop?task=boxes')
    expect(items[1].querySelector('p.note.none')?.textContent).toBe('No release note.')
  })
  it('done-list: with nothing done, it says so', () => {
    const d = data()
    d.tasks = d.tasks.filter((t) => t.id === 'open')
    render(<SprintReviewView data={d} planId="p1" />)
    expect(screen.getByText('No task in this plan is done.').className).toBe('empty')
    expect(screen.queryByRole('list', { name: 'Done' })).toBeNull()
  })
  it('left-list: a finished plan lists what carried over, with a note only when there is one', () => {
    const { rerender } = render(<SprintReviewView data={data()} planId="p1" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Carried over' }).id).toBe('review-left')
    const left = screen.getByRole('list', { name: 'Carried over' })
    expect(within(left).getByRole('link', { name: 'Paint fence' }).getAttribute('href')).toBe('#/planner/list/tasks?task=open')
    expect(left.querySelector('p.note')?.textContent).toBe('Half the fence is painted.')
    const plain = data()
    plain.tasks = plain.tasks.map((t) => (t.id === 'open' ? { ...t, releaseNote: undefined } : t))
    rerender(<SprintReviewView data={plain} planId="p1" />)
    expect(within(screen.getByRole('list', { name: 'Carried over' })).queryByText('No release note.')).toBeNull()
    rerender(<SprintReviewView data={data(plan({ carried: [] }))} planId="p1" />)
    expect(screen.getByText('Nothing carried over.').className).toBe('empty')
  })
  it('left-list: a plan not finished lists what is not done yet, or says everything is done', () => {
    const { rerender } = render(<SprintReviewView data={stillOpen()} planId="p1" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Not done yet' })).toBeTruthy()
    expect(within(screen.getByRole('list', { name: 'Not done yet' })).getByRole('link', { name: 'Paint fence' })).toBeTruthy()
    const allDone = stillOpen()
    allDone.tasks = allDone.tasks.filter((t) => t.id !== 'open')
    rerender(<SprintReviewView data={allDone} planId="p1" />)
    expect(screen.getByText('Everything in this plan is done.').className).toBe('empty')
  })
  it('left-list: a plan finished before Planner noted what carried over says so', () => {
    render(<SprintReviewView data={data(plan({ carried: undefined }))} planId="p1" />)
    expect(screen.getByText('This plan was finished before Planner noted what carried over, so its unfinished tasks are not listed.').className).toBe('hint')
  })
  it('release-notes: with onReleaseNote, every task has a form that saves its note; without it, nothing can be changed', async () => {
    const onReleaseNote = vi.fn(() => true)
    const { unmount } = render(<SprintReviewView data={data()} planId="p1" onReleaseNote={onReleaseNote} />)
    expect(screen.getAllByRole('button', { name: /^Save release note: / })).toHaveLength(3)
    const box = screen.getByLabelText('Release note: Sort shed')
    await userEvent.clear(box)
    await userEvent.type(box, 'Shelves are up.')
    await userEvent.click(screen.getByRole('button', { name: 'Save release note: Sort shed' }))
    expect(onReleaseNote).toHaveBeenCalledWith('shed', 'Shelves are up.')
    unmount()
    render(<SprintReviewView data={data()} planId="p1" />)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(screen.queryAllByRole('textbox')).toHaveLength(0)
  })
  it('back: the page ends with the way back to Focus plans', () => {
    const { container } = render(<SprintReviewView data={data()} planId="p1" />)
    const last = container.querySelector('section.sprint-review')?.lastElementChild
    expect(last?.textContent).toBe('Back to Focus plans')
    expect(last?.querySelector('a')?.getAttribute('href')).toBe('#/planner/focus')
  })
})
