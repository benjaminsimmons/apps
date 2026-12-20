// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MenuTransferPage, type MenuTransferPageProps } from '../src/menu/MenuTransferPage.tsx'
import { exportJson } from '../src/menu/transfer.ts'
import type { MenuData } from '../src/menu/types.ts'
import { geminiReply } from './gemini-reply.ts'
import { sampleData } from './menu-fixtures.ts'
import { usePageData } from './menu-page-data.ts'

const from = sampleData()
function Page({ onData, ...rest }: { onData?: (d: MenuData) => void } & Partial<MenuTransferPageProps>) {
  const { data, actions } = usePageData(from, onData)
  return <MenuTransferPage data={data} today="2027-01-03" actions={actions} message="" geminiKey="" fetchFn={geminiReply('')} {...rest} />
}
const names = (d: MenuData | undefined) => d?.meals.filter((x) => x.deleted !== true).map((x) => x.name)

describe('MenuTransferPage', () => {
  it('backup', async () => {
    const blobs: Blob[] = []
    const files: string[] = []
    Object.assign(URL, { createObjectURL: (b: Blob) => { blobs.push(b); return 'blob:x' }, revokeObjectURL: () => undefined })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { files.push(this.download) })
    render(<Page />)
    await userEvent.click(screen.getByRole('button', { name: 'Download backup' }))
    click.mockRestore()
    expect(files).toEqual(['menu-backup-2027-01-03.json'])
    expect(await blobs[0].text()).toBe(exportJson(from))
  })
  it('no-key', () => {
    render(<Page />)
    expect(screen.getByRole('heading', { level: 2, name: 'Ask an AI' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ask Gemini here' })).toBeNull()
  })
  it('apply-undo', async () => {
    const onData = vi.fn<(d: MenuData) => void>()
    const file = sampleData()
    file.meals.push({ ...file.meals[0], id: 'gemini-one', name: 'Fish tacos' })
    render(<Page onData={onData} geminiKey="k" fetchFn={geminiReply('```json\n' + exportJson(file) + '\n```')} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await userEvent.click(await screen.findByRole('button', { name: "Apply Gemini's changes" }))
    expect(names(onData.mock.lastCall?.[0])).toContain('Fish tacos')
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(names(onData.mock.lastCall?.[0])).not.toContain('Fish tacos')
  })
})
