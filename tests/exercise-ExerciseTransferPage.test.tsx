// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseTransferPage, type ExerciseTransferPageProps } from '../src/exercise/ExerciseTransferPage.tsx'
import { exportJson } from '../src/exercise/transfer.ts'
import type { ExerciseData } from '../src/exercise/types.ts'
import { geminiReply } from './gemini-reply.ts'
import { sampleData } from './exercise-fixtures.ts'
import { usePageData } from './exercise-page-data.ts'

const from = sampleData()
function Page({ onData, ...rest }: { onData?: (d: ExerciseData) => void } & Partial<ExerciseTransferPageProps>) {
  const { data, actions } = usePageData(from, onData)
  return <ExerciseTransferPage data={data} today="2027-01-03" actions={actions} message="" geminiKey="" fetchFn={geminiReply('')} {...rest} />
}
const names = (d: ExerciseData | undefined) => d?.exercises.filter((x) => x.deleted !== true).map((x) => x.name)

describe('ExerciseTransferPage', () => {
  it('backup', async () => {
    const blobs: Blob[] = []
    const files: string[] = []
    Object.assign(URL, { createObjectURL: (b: Blob) => { blobs.push(b); return 'blob:x' }, revokeObjectURL: () => undefined })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { files.push(this.download) })
    render(<Page />)
    await userEvent.click(screen.getByRole('button', { name: 'Download backup' }))
    click.mockRestore()
    expect(files).toEqual(['exercise-backup-2027-01-03.json'])
    expect(await blobs[0].text()).toBe(exportJson(from))
  })
  it('no-key', () => {
    render(<Page />)
    expect(screen.getByRole('heading', { level: 2, name: 'Ask an AI' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ask Gemini here' })).toBeNull()
  })
  it('apply-undo', async () => {
    const onData = vi.fn<(d: ExerciseData) => void>()
    const file = sampleData()
    file.exercises.push({ ...file.exercises[0], id: 'gemini-one', name: 'Dead bug' })
    render(<Page onData={onData} geminiKey="k" fetchFn={geminiReply('```json\n' + exportJson(file) + '\n```')} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await userEvent.click(await screen.findByRole('button', { name: "Apply Gemini's changes" }))
    expect(names(onData.mock.lastCall?.[0])).toContain('Dead bug')
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(names(onData.mock.lastCall?.[0])).not.toContain('Dead bug')
  })
})
