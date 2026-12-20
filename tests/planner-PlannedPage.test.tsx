// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PlannedPage } from '../src/planner/PlannedPage.tsx'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

const start = (extras: boolean): PlannerData => {
  const d = sampleData([
    sampleTask('a', 'shop', { title: 'Milk', due: '2027-03-05' }), sampleTask('b', 'tasks', { title: 'Bread', due: '2027-03-02', focusId: 'p' }),
    sampleTask('c', 'tasks', { title: 'No date' }),
  ])
  d.settings = { ...d.settings, extras }
  d.plans = [{ id: 'p', name: 'Pantry', goal: '', start: '2027-01-01', end: '2027-04-01', finished: false, updatedAt: '2020-01-01T00:00:00.000Z' }]
  return d
}
function Page({ from, onData, onOpen = () => undefined }: { from: PlannerData; onData?: (d: PlannerData) => void; onOpen?: (id: string) => void }) {
  const { data, actions } = usePageData(from, onData)
  return <PlannedPage data={data} today="2027-03-05" selectedId={null} actions={actions} onOpen={onOpen} />
}
const titles = () => Array.from(document.querySelectorAll('.tasks .title')).map((e) => e.textContent)
const headings = () => Array.from(document.querySelectorAll('.task-group h2')).map((e) => e.textContent)

describe('PlannedPage', () => {
  beforeEach(() => { localStorage.removeItem('planner-planned') })
  it('tasks', async () => {
    const onOpen = vi.fn()
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page from={start(false)} onOpen={onOpen} onData={onData} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Planned' })).toBeTruthy()
    expect(screen.getByText('Tasks with a due date, soonest first.')).toBeTruthy()
    expect(titles()).toEqual(['Bread', 'Milk'])
    await userEvent.click(screen.getByRole('button', { name: 'Milk' }))
    expect(onOpen).toHaveBeenCalledWith('a')
    await userEvent.type(screen.getByLabelText('Add a task'), 'Jam{Enter}')
    expect(onData.mock.lastCall?.[0].tasks.at(-1)?.title).toBe('Jam')
  })
  it('show', async () => {
    const { unmount } = render(<Page from={start(false)} />)
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'overdue')
    expect(titles()).toEqual(['Bread'])
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'tomorrow')
    expect(screen.getByText('No tasks here. Choose All planned to see the rest.')).toBeTruthy()
    unmount()
    render(<Page from={start(false)} />)
    expect((screen.getByLabelText('Show') as HTMLSelectElement).value).toBe('tomorrow')
  })
  it('group', async () => {
    const { unmount } = render(<Page from={start(true)} />)
    await userEvent.selectOptions(screen.getByLabelText('Group by'), 'plan')
    expect(headings()).toEqual(['Pantry', 'No Focus plan'])
    unmount()
    // With the extras off again, a kept "Focus plan" choice groups nothing.
    render(<Page from={start(false)} />)
    expect(headings()).toEqual([])
    await userEvent.selectOptions(screen.getByLabelText('Group by'), 'list')
    expect(headings().sort()).toEqual(['Shopping', 'Tasks'])
  })
})
