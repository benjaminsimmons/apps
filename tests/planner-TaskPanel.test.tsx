// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TaskPanel, type TaskPanelProps } from '../src/planner/TaskPanel.tsx'
import type { FetchLike } from '../src/shared/driveStore.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

const from = sampleData([sampleTask('a', 'shop', { title: 'Buy milk', steps: [{ id: 's1', title: 'Find bag', done: false }, { id: 's2', title: 'Walk', done: false }] }),
  sampleTask('b', 'shop', { title: 'Buy eggs' })])
const answer = (text: string): FetchLike => async () => ({ ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) })
function Page({ open = 'a', start = from, onData, ...rest }: { open?: string | null; start?: PlannerData; onData?: (d: PlannerData) => void } & Partial<TaskPanelProps>) {
  const { data, actions } = usePageData(start, onData)
  return <TaskPanel task={data.tasks.find((t) => t.id === open) ?? null} data={data} actions={actions} inert={false} geminiKey="" fetchFn={answer('1. Check fridge')}
    onNote={() => undefined} onClose={() => undefined} {...rest}>{rest.children ?? <p>A message</p>}</TaskPanel>
}

describe('TaskPanel', () => {
  it('no-task', () => {
    const { container } = render(<Page open={null} />)
    expect(container.innerHTML).toBe('')
  })
  it('details', async () => {
    const onClose = vi.fn()
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page onClose={onClose} onData={onData} />)
    const title = screen.getByLabelText('Title')
    expect(screen.getByText('A message').compareDocumentPosition(screen.getByLabelText('Find bag')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await userEvent.clear(title)
    await userEvent.type(title, 'Buy oat milk')
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onData.mock.lastCall?.[0].tasks[0].title).toBe('Buy oat milk')
    expect(onClose).toHaveBeenCalledTimes(1)
  })
  it('delete', async () => {
    const onClose = vi.fn()
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page onClose={onClose} onData={onData} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete task' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this task' }))
    expect(onData.mock.lastCall?.[0].tasks[0].deleted).toBe(true)
    expect(onClose).toHaveBeenCalled()
  })
  it('steps', async () => {
    const onData = vi.fn<(d: PlannerData) => void>()
    const { unmount } = render(<Page onData={onData} />)
    expect(screen.queryByRole('button', { name: /^Move/ })).toBeNull()
    expect(screen.getByLabelText('Find bag').closest('li')?.getAttribute('draggable')).toBe('true')
    expect(screen.queryByRole('button', { name: 'Suggest steps with Gemini' })).toBeNull()
    await userEvent.type(screen.getByLabelText('Add a step'), 'Pay{Enter}')
    expect(onData.mock.lastCall?.[0].tasks[0].steps.map((s) => s.title)).toEqual(['Find bag', 'Walk', 'Pay'])
    unmount()
    render(<Page start={{ ...from, settings: { ...from.settings, moveButtons: true } }} onData={onData} />)
    await userEvent.click(screen.getByRole('button', { name: 'Move down: Find bag' }))
    expect(onData.mock.lastCall?.[0].tasks[0].steps.map((s) => s.title)).toEqual(['Walk', 'Find bag'])
  })
  it('reminder', async () => {
    const blobs: Blob[] = []
    Object.assign(URL, { createObjectURL: (b: Blob) => { blobs.push(b); return 'blob:x' }, revokeObjectURL: () => undefined })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    const start = sampleData([sampleTask('a', 'shop', { title: 'Buy milk', due: '2027-03-09', remind: '2027-03-09T09:00' })])
    render(<Page start={start} />)
    await userEvent.type(screen.getByLabelText('Title'), ' today')
    await userEvent.click(screen.getByRole('button', { name: 'Download reminder' }))
    expect(blobs[0].type).toBe('text/calendar')
    expect(await blobs[0].text()).toContain('SUMMARY:Buy milk today')
    click.mockRestore()
  })
  it('suggest', async () => {
    const onNote = vi.fn()
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page geminiKey="k" onNote={onNote} onData={onData} />)
    await userEvent.click(screen.getByRole('button', { name: 'Suggest steps with Gemini' }))
    await waitFor(() => expect(onData.mock.lastCall?.[0].tasks[0].steps.at(-1)?.title).toBe('Check fridge'))
    expect(onNote).toHaveBeenCalledWith('')
  })
  it('suggest-fails', async () => {
    const onNote = vi.fn()
    render(<Page geminiKey="k" onNote={onNote} fetchFn={async () => { throw new TypeError('Failed to fetch') }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Suggest steps with Gemini' }))
    await waitFor(() => expect(onNote).toHaveBeenCalledWith(expect.stringMatching(/Could not reach Gemini/)))
  })
  it('still-answering', async () => {
    let reply: () => void = () => undefined
    const fetchFn: FetchLike = () => new Promise((resolve) => { reply = () => { void answer('1. Check fridge')('', {}).then(resolve) } })
    const { rerender } = render(<Page geminiKey="k" fetchFn={fetchFn} />)
    await userEvent.click(screen.getByRole('button', { name: 'Suggest steps with Gemini' }))
    const waiting = screen.getAllByRole('button').map((b) => (b as HTMLButtonElement).disabled)
    expect(waiting).toContain(true)
    // Closed and opened again while Gemini is still answering: the button is still off.
    rerender(<Page open={null} geminiKey="k" fetchFn={fetchFn} />)
    rerender(<Page geminiKey="k" fetchFn={fetchFn} />)
    expect(screen.getAllByRole('button').map((b) => (b as HTMLButtonElement).disabled)).toEqual(waiting)
    reply()
    await screen.findByLabelText('Check fridge')
  })
})
