// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SprintsPage } from '../src/builder/SprintsPage.tsx'
import { LAST_SPRINT_SLOT } from '../src/builder/sprints.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

beforeEach(() => { localStorage.clear() })

// "App Builder: one Sprints page and menu box, with only Focus plans left in Planner".
const at = '2027-01-01T00:00:00.000Z'
const plan = (id: string, name: string, extra = {}) => ({ id, name, goal: '', start: '2027-03-01', end: '2027-03-14', finished: false, sprint: true, updatedAt: at, ...extra })
const data = (): PlannerData => {
  const d = sampleData([
    sampleTask('a', 'tasks', { title: 'Show a best', focusId: 's' }), sampleTask('b', 'tasks', { title: 'Open the map', focusId: 's', done: true }),
    sampleTask('c', 'tasks', { title: 'Welcome page', focusId: 's' }), sampleTask('z', 'tasks', { title: 'Elsewhere' }),
  ])
  d.settings = { extras: true, codingWithAi: true }
  d.plans = [plan('s', 'Faster builds', { goal: 'Use less' }), plan('later', 'Next one', { start: '2027-04-01', end: '2027-04-10' }), plan('old', 'Last one', { finished: true, carried: [] }), plan('f', 'Spring clean', { sprint: undefined })]
  return d
}
function Page({ from, planId = '', tab, go = () => undefined, onData }: { from: PlannerData; planId?: string; tab?: string; go?: (hash: string) => void; onData?: (d: PlannerData) => void }) {
  const { data: now, actions } = usePageData(from, onData)
  return <SprintsPage data={now} today="2027-03-02" actions={actions} planId={planId} tab={tab} go={go} onOpen={vi.fn()} />
}
const currentTab = () => within(screen.getByRole('navigation', { name: 'Parts of this sprint' })).getAllByRole('link').find((a) => a.getAttribute('aria-current') === 'page')?.textContent

describe('SprintsPage', () => {
  it('none: with no sprint the form to start one shows; starting it saves a sprint and opens it', async () => {
    const d = data()
    d.plans = [plan('f', 'Spring clean', { sprint: undefined })]
    const go = vi.fn()
    let saved = d
    render(<Page from={d} go={go} onData={(x) => { saved = x }} />)
    expect(screen.getByText(/^No sprint yet/)).toBeTruthy()
    expect([(screen.getByLabelText('Start') as HTMLInputElement).value, (screen.getByLabelText('End') as HTMLInputElement).value]).toEqual(['2027-03-02', '2027-03-15'])
    await userEvent.type(screen.getByLabelText('Name'), 'Easier on the phone')
    await userEvent.type(screen.getByLabelText('Goal'), 'Fewer taps')
    await userEvent.click(screen.getByRole('button', { name: 'Start sprint' }))
    const made = saved.plans.at(-1)
    expect(made).toMatchObject({ name: 'Easier on the phone', goal: 'Fewer taps', sprint: true })
    expect(go).toHaveBeenCalledWith('#/builder/sprints/' + String(made?.id))
    expect(document.activeElement?.textContent).toBe('Sprints')
  })
  it('chooser: the open sprints and the finished ones, never a Focus plan; choosing goes to it', async () => {
    const go = vi.fn()
    render(<Page from={data()} planId="s" go={go} />)
    const box = screen.getByLabelText('Sprint', { selector: 'select' }) as HTMLSelectElement
    expect(Array.from(box.options).map((o) => o.textContent)).toEqual(['Faster builds', 'Next one', 'Last one'])
    expect(box.value).toBe('s')
    await userEvent.selectOptions(box, 'later')
    expect(go).toHaveBeenCalledWith('#/builder/sprints/later')
  })
  it('new-sprint: choosing another sprint, here or in the menu, closes the New sprint form', async () => {
    const d = data()
    const { rerender } = render(<Page from={d} planId="s" />)
    await userEvent.click(screen.getByRole('button', { name: 'New sprint' }))
    expect(screen.getByRole('button', { name: 'Start sprint' })).toBeTruthy()
    rerender(<Page from={d} planId="later" />)
    expect(screen.queryByRole('button', { name: 'Start sprint' })).toBeNull()
    expect(currentTab()).toBe('Choose tasks')
  })
  it('tabs: opens on Progress, or on Choose tasks while the sprint is empty; the address can name the tab', () => {
    const first = render(<Page from={data()} planId="s" />)
    expect(currentTab()).toBe('Progress')
    expect(screen.getByText('Goal:').parentElement?.textContent).toBe('Goal: Use less')
    expect(screen.getByText('1 of 3 done · 12 days left')).toBeTruthy()
    expect(localStorage.getItem(LAST_SPRINT_SLOT)).toBe('s')
    first.unmount()
    const empty = render(<Page from={data()} planId="later" />)
    expect(currentTab()).toBe('Choose tasks')
    expect(screen.getByText('0 of 0 done · starts 1 Apr')).toBeTruthy()
    empty.unmount()
    render(<Page from={data()} planId="s" tab="review" />)
    expect(currentTab()).toBe('Review')
    expect(screen.getByRole('heading', { name: 'Done so far (1)' })).toBeTruthy()
  })
  it('no id: opens the sprint last looked at, otherwise the one with the latest start', () => {
    const first = render(<Page from={data()} />)
    expect((screen.getByLabelText('Sprint', { selector: 'select' }) as HTMLSelectElement).value).toBe('later')
    first.unmount()
    localStorage.setItem(LAST_SPRINT_SLOT, 's')
    render(<Page from={data()} />)
    expect((screen.getByLabelText('Sprint', { selector: 'select' }) as HTMLSelectElement).value).toBe('s')
  })
  it('not-here: an address of a Focus plan, or of a sprint that is gone, says so', () => {
    render(<Page from={data()} planId="f" />)
    expect(screen.getByText(/^That sprint is not here\./)).toBeTruthy()
  })
  it('progress: tasks still to do come first; Start work starts one, and Start work on all the rest', async () => {
    let saved = data()
    render(<Page from={data()} planId="s" onData={(x) => { saved = x }} />)
    expect(screen.getAllByRole('checkbox').map((c) => c.getAttribute('aria-label'))).toEqual(['Complete: Show a best', 'Complete: Welcome page', 'Complete: Open the map'])
    await userEvent.click(screen.getByRole('button', { name: 'Start work: Show a best' }))
    expect(screen.getByRole('status').textContent).toBe('Work started on 1 task.')
    expect(saved.tasks.filter((t) => t.work !== undefined).map((t) => t.id)).toEqual(['a'])
    await userEvent.click(screen.getByRole('button', { name: /^Start work on all/ }))
    expect(saved.tasks.filter((t) => t.work !== undefined).map((t) => t.id)).toEqual(['a', 'c'])
    expect(screen.queryByRole('button', { name: /^Start work/ })).toBeNull()
  })
  it('coding-off: with Coding with AI off there is no Start work', () => {
    const d = data()
    d.settings = { ...d.settings, codingWithAi: false }
    render(<Page from={d} planId="s" />)
    expect(screen.queryByRole('button', { name: /^Start work/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Finish this sprint: Faster builds' })).toBeTruthy()
  })
  it('finish: the sprint then shows its review alone, with what carried over, and can be opened again', async () => {
    render(<Page from={data()} planId="s" />)
    await userEvent.click(screen.getByRole('button', { name: 'Finish this sprint: Faster builds' }))
    expect(screen.queryByRole('navigation', { name: 'Parts of this sprint' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Carried over (2)' })).toBeTruthy()
    expect(document.activeElement?.textContent).toBe('Sprints')
    await userEvent.click(screen.getByRole('button', { name: 'Reopen this sprint: Faster builds' }))
    expect(screen.getByRole('navigation', { name: 'Parts of this sprint' })).toBeTruthy()
  })
  it('edit: one form saves the name, goal and dates', async () => {
    let saved = data()
    render(<Page from={data()} planId="s" onData={(x) => { saved = x }} />)
    const name = screen.getByLabelText('Name')
    await userEvent.clear(name)
    await userEvent.type(name, 'Quicker builds')
    await userEvent.click(screen.getByRole('button', { name: 'Save sprint' }))
    expect(saved.plans[0]).toMatchObject({ name: 'Quicker builds', goal: 'Use less', start: '2027-03-01', end: '2027-03-14' })
    expect(screen.getByText('Saved.')).toBeTruthy()
  })
})
