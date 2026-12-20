// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { exportJson } from '../src/trip/transfer.ts'
import { TripTransferPage, type TripTransferPageProps } from '../src/trip/TripTransferPage.tsx'
import type { TripData } from '../src/trip/types.ts'
import { sampleData, sampleTodo } from './trip-fixtures.ts'
import { usePageData } from './trip-page-data.ts'

const from = sampleData()
const reply = (text: string): FetchLike => async () => ({ ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) })
function Page({ onData, ...rest }: { onData?: (d: TripData) => void } & Partial<TripTransferPageProps>) {
  const { data, actions } = usePageData(from, onData)
  return <TripTransferPage data={data} today="2027-01-10" actions={actions} message="" geminiKey="" fetchFn={reply('')} {...rest} />
}
const open = (d: TripData | undefined) => d?.todos.filter((t) => t.deleted !== true).map((t) => t.title)

describe('TripTransferPage', () => {
  it('backup', async () => {
    const blobs: Blob[] = []
    const names: string[] = []
    Object.assign(URL, { createObjectURL: (b: Blob) => { blobs.push(b); return 'blob:x' }, revokeObjectURL: () => undefined })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download) })
    render(<Page />)
    await userEvent.click(screen.getByRole('button', { name: 'Download backup' }))
    click.mockRestore()
    expect(names).toEqual(['trip-backup-2027-01-10.json'])
    expect(await blobs[0].text()).toBe(exportJson(from))
  })
  it('no-key', () => {
    render(<Page />)
    expect(screen.getByRole('heading', { level: 2, name: 'Ask an AI' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ask Gemini here' })).toBeNull()
  })
  it('apply-undo', async () => {
    const onData = vi.fn<(d: TripData) => void>()
    const file = sampleData()
    file.todos.push(sampleTodo('rail', 'lis', { title: 'Buy a rail pass' }))
    render(<Page onData={onData} geminiKey="k" fetchFn={reply('```json\n' + exportJson(file) + '\n```')} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await userEvent.click(await screen.findByRole('button', { name: "Apply Gemini's changes" }))
    expect(open(onData.mock.lastCall?.[0])).toContain('Buy a rail pass')
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(open(onData.mock.lastCall?.[0])).not.toContain('Buy a rail pass')
  })
})
