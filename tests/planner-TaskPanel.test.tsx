// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TaskPanel, type TaskPanelProps } from '../src/planner/TaskPanel.tsx'
import type { FetchLike } from '../src/shared/driveStore.ts'
import type { PlannerData } from '../src/planner/types.ts'
import type { AttachmentStore } from '../src/shared/attachments.ts'
import { AttachmentStoreContext } from '../src/shared/attachContext.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'
import { setCoding } from '../src/planner/codingSetting.ts'
import { reviewedTask } from './planner-work-fixtures.ts'

const from = sampleData([sampleTask('a', 'shop', { title: 'Buy milk', steps: [{ id: 's1', title: 'Find bag', done: false }, { id: 's2', title: 'Walk', done: false }] }),
  sampleTask('b', 'shop', { title: 'Buy eggs' })])
const answer = (text: string): FetchLike => async () => ({ ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) })
function Page({ open = 'a', start = from, onData, store = null, ...rest }: { open?: string | null; start?: PlannerData; onData?: (d: PlannerData) => void; store?: AttachmentStore | null } & Partial<TaskPanelProps>) {
  const { data, actions } = usePageData(start, onData)
  return (
    <AttachmentStoreContext.Provider value={store}>
      <TaskPanel task={data.tasks.find((t) => t.id === open) ?? null} data={data} actions={actions} inert={false} geminiKey="" fetchFn={answer('1. Check fridge')}
        onNote={() => undefined} onClose={() => undefined} {...rest}>{rest.children ?? <p>A message</p>}</TaskPanel>
    </AttachmentStoreContext.Provider>
  )
}
const coded = setCoding(from, true, new Date('2027-03-06T09:00:00.000Z'))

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
  it('google-calendar', async () => {
    const opened = vi.spyOn(window, 'open').mockReturnValue(null)
    render(<Page start={sampleData([sampleTask('a', 'shop', { title: 'Buy milk', due: '2027-03-09', remind: '2027-03-09T09:00', notes: 'private' })])} />)
    await userEvent.type(screen.getByLabelText('Title'), ' today')
    await userEvent.click(screen.getByRole('button', { name: 'Add to Google Calendar' }))
    const url = new URL(String(opened.mock.lastCall?.[0]))
    expect(url.host).toBe('calendar.google.com')
    expect(url.searchParams.get('text'), 'with what was just typed').toBe('Buy milk today')
    expect(url.href).not.toContain('private')
    opened.mockRestore()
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
  it('write-notes', async () => {
    const onNote = vi.fn()
    const onData = vi.fn<(d: PlannerData) => void>()
    const asked: string[] = []
    const fetchFn: FetchLike = async (url, init) => { asked.push(String(init?.body ?? '')); return answer('{"notes": "Check the use-by date.", "steps": ["Take a bag", "Pay"]}')(url, init) }
    render(<Page geminiKey="k" onNote={onNote} onData={onData} fetchFn={fetchFn} />)
    await userEvent.click(screen.getByRole('button', { name: 'Write notes and steps with Gemini' }))
    expect(asked[0]).toContain('Task: Buy milk')
    // Shown first: nothing has changed yet.
    const offer = await screen.findByRole('region', { name: 'Notes and steps from Gemini' })
    expect(offer.textContent).toContain('Check the use-by date.')
    expect(Array.from(offer.querySelectorAll('ol > li')).map((li) => li.textContent)).toEqual(['Take a bag', 'Pay'])
    expect(onData.mock.lastCall?.[0].tasks[0].notes ?? '').toBe('')
    expect(onNote).toHaveBeenCalledWith('')
    await userEvent.click(screen.getByRole('button', { name: 'Add these notes and steps' }))
    const task = onData.mock.lastCall?.[0].tasks[0]
    expect(task?.notes).toBe('Check the use-by date.')
    expect(task?.steps.map((s) => s.title)).toEqual(['Find bag', 'Walk', 'Take a bag', 'Pay'])
    expect((screen.getByLabelText('Notes') as HTMLTextAreaElement).value).toBe('Check the use-by date.')
    expect(screen.queryByRole('region', { name: 'Notes and steps from Gemini' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Write notes and steps with Gemini' })).toBeTruthy()
  })
  it('write-notes-discard', async () => {
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page geminiKey="k" onData={onData} fetchFn={answer('{"notes": "N", "steps": ["S"]}')} />)
    await userEvent.click(screen.getByRole('button', { name: 'Write notes and steps with Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }))
    expect(onData).not.toHaveBeenCalled()
    expect(screen.queryByRole('region', { name: 'Notes and steps from Gemini' })).toBeNull()
  })
  it('write-notes-other-task', async () => {
    // A suggestion for one task is not offered on another.
    const { rerender } = render(<Page geminiKey="k" fetchFn={answer('{"notes": "N"}')} />)
    await userEvent.click(screen.getByRole('button', { name: 'Write notes and steps with Gemini' }))
    await screen.findByRole('region', { name: 'Notes and steps from Gemini' })
    rerender(<Page open="b" geminiKey="k" fetchFn={answer('{"notes": "N"}')} />)
    expect(screen.queryByRole('region', { name: 'Notes and steps from Gemini' })).toBeNull()
  })
  it('write-notes-fails', async () => {
    const onNote = vi.fn()
    const { unmount } = render(<Page geminiKey="k" onNote={onNote} fetchFn={answer('Sorry, I cannot help.')} />)
    await userEvent.click(screen.getByRole('button', { name: 'Write notes and steps with Gemini' }))
    await waitFor(() => expect(onNote).toHaveBeenCalledWith("Gemini's answer could not be read. Try again."))
    unmount()
    render(<Page geminiKey="k" onNote={onNote} fetchFn={async () => { throw new TypeError('Failed to fetch') }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Write notes and steps with Gemini' }))
    await waitFor(() => expect(onNote).toHaveBeenCalledWith(expect.stringMatching(/Could not reach Gemini/)))
  })
  it('write-notes-no-key', () => {
    render(<Page />)
    expect(screen.queryByRole('button', { name: 'Write notes and steps with Gemini' })).toBeNull()
  })
  it('work ("Planner: move the app building screens into their own app that uses the same tasks file"): Planner shows only the stage and the way to App Builder, and drafts no spec card', () => {
    const w = reviewedTask({ branch: 'planner-agents' })
    const { unmount } = render(<Page open="w" start={sampleData([w])} geminiKey="k" />)
    const status = screen.getByRole('region', { name: 'App Builder' })
    expect(status.textContent).toContain('Work order: Going onto the test site.')
    expect(screen.getByRole('link', { name: 'Open in App Builder' }).getAttribute('href')).toBe('#/builder/list/' + w.listId + '?task=w')
    expect(screen.queryByRole('region', { name: 'Work order' })).toBeNull()
    for (const name of ['Start work', 'Draft a spec card with Gemini', 'Check this task is ready with Gemini', 'Review the branch with Gemini']) expect(screen.queryByRole('button', { name })).toBeNull()
    unmount()
    const off = render(<Page open="w" start={setCoding(sampleData([w]), false, new Date('2027-03-06T09:00:00.000Z'))} />)
    expect(screen.queryByRole('region', { name: 'App Builder' })).toBeNull()
    off.unmount()
    render(<Page start={coded} />)
    expect(screen.getByRole('region', { name: 'App Builder' }).textContent).toBe('Open in App Builder')
  })
})
