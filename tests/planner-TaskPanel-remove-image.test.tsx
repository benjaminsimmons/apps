// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TaskPanel } from '../src/planner/TaskPanel.tsx'
import type { FetchLike } from '../src/shared/driveStore.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

// "Planner: an Add image button in Task details that shrinks the image to fit", round 2: Remove takes the image off the open task.
const PNG = 'data:image/png;base64,'
const before = { id: 'i1', kind: 'image' as const, data: PNG + 'AAAA', caption: 'Before', at: '2027-03-05T09:00:00.000Z' }
const after = { id: 'i2', kind: 'image' as const, data: PNG + 'BBBB', caption: 'After', at: '2027-03-05T09:01:00.000Z' }
const from = sampleData([sampleTask('a', 'shop', { title: 'Fix the menu', attachments: [before, after] }), sampleTask('b', 'shop', { title: 'Buy eggs', attachments: [before] })])
const offline: FetchLike = async () => { throw new Error('No network in this test') }
function Page({ onData }: { onData: (d: PlannerData) => void }) {
  const { data, actions } = usePageData(from, onData)
  return (
    <TaskPanel task={data.tasks.find((t) => t.id === 'a') ?? null} data={data} actions={actions} inert={false} geminiKey="" fetchFn={offline}
      onNote={() => undefined} onClose={() => undefined}><p>A message</p></TaskPanel>
  )
}

describe('TaskPanel remove image', () => {
  it('remove-image: Remove, then Yes, remove it, saves the task without that image, and it goes from Screenshots', async () => {
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page onData={onData} />)
    await userEvent.click(screen.getByRole('button', { name: 'Remove: Before' }))
    expect(onData).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Yes, remove it' }))
    const saved = onData.mock.lastCall?.[0]
    expect(saved?.tasks.find((t) => t.id === 'a')?.attachments).toEqual([after])
    expect(saved?.tasks.find((t) => t.id === 'b')?.attachments).toEqual([before])
    expect(screen.queryByRole('button', { name: 'Show full size: Before' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Show full size: After' })).toBeTruthy()
  })
})
