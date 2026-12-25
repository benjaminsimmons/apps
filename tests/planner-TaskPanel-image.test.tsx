// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TaskPanel } from '../src/planner/TaskPanel.tsx'
import type { FetchLike } from '../src/shared/driveStore.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

// "Planner: an Add image button in Task details that shrinks the image to fit": the image the person chooses is saved on the open task.
const from = sampleData([sampleTask('a', 'shop', { title: 'Fix the menu' }), sampleTask('b', 'shop', { title: 'Buy eggs' })])
const offline: FetchLike = async () => { throw new Error('No network in this test') }
function Page({ onData }: { onData: (d: PlannerData) => void }) {
  const { data, actions } = usePageData(from, onData)
  return (
    <TaskPanel task={data.tasks.find((t) => t.id === 'a') ?? null} data={data} actions={actions} inert={false} geminiKey="" fetchFn={offline}
      onNote={() => undefined} onClose={() => undefined}><p>A message</p></TaskPanel>
  )
}
// The first bytes of a PNG: small enough to be kept as it is.
const PNG = new File([Uint8Array.from([0x89, 0x50, 0x4e, 0x47])], 'menu.png', { type: 'image/png' })

describe('TaskPanel add image', () => {
  it('add-image: an image chosen in Task details is saved on that task with its caption, and shows under Screenshots', async () => {
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page onData={onData} />)
    await userEvent.upload(screen.getByLabelText('Add image'), PNG)
    await userEvent.type(await screen.findByLabelText('Caption (optional)'), 'Menu before')
    await userEvent.click(screen.getByRole('button', { name: 'Add to task' }))
    const saved = onData.mock.lastCall?.[0]
    expect(saved?.tasks.find((t) => t.id === 'a')?.attachments).toEqual([
      { id: expect.any(String), kind: 'image', data: 'data:image/png;base64,iVBORw==', caption: 'Menu before', at: expect.any(String) },
    ])
    expect(saved?.tasks.find((t) => t.id === 'b')?.attachments).toBeUndefined()
    expect(screen.getByRole('button', { name: 'Show full size: Menu before' })).toBeTruthy()
    expect(screen.queryByRole('form', { name: 'New image' })).toBeNull()
  })
})
