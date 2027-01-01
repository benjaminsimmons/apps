// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DatesPage, type DatesPageProps } from '../src/menu/DatesPage.tsx'
import type { MenuData } from '../src/menu/types.ts'
import { geminiReply } from './gemini-reply.ts'
import { sampleData } from './menu-fixtures.ts'
import { usePageData } from './menu-page-data.ts'

const from = sampleData()
function Page({ onData, ...rest }: { onData?: (d: MenuData) => void } & Partial<DatesPageProps>) {
  const { data, actions } = usePageData(from, onData)
  return <DatesPage data={data} today="2027-01-03" actions={actions} listener={null} geminiKey="" fetchFn={geminiReply('')} {...rest} />
}
const say = async (text: string): Promise<void> => {
  await userEvent.click(screen.getByLabelText('Foods and their dates'))
  await userEvent.paste(text)
  await userEvent.click(screen.getByRole('button', { name: 'Read the dates' }))
}

describe('DatesPage', () => {
  it('record', async () => {
    const onData = vi.fn<(d: MenuData) => void>()
    render(<Page onData={onData} />)
    await say('chicken 5th Jan')
    expect(onData.mock.lastCall?.[0].weeks[0].bestBefore).toEqual({ 'chicken thigh': '2027-01-05' })
  })
  it('gemini', async () => {
    const onData = vi.fn<(d: MenuData) => void>()
    const asked: string[] = []
    render(<Page onData={onData} geminiKey="k" fetchFn={geminiReply('[{"item":"the mince","date":"2027-01-01"}]', asked)} />)
    await say('the mince is good till new years day')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini to read it' }))
    await vi.waitFor(() => expect(onData.mock.lastCall?.[0].weeks[0].bestBefore).toEqual({ 'beef mince': '2027-01-01' }))
    expect(asked[0]).toContain('Beef mince, Chicken thighs, Cos lettuce')
  })
  it('gemini-nothing', async () => {
    render(<Page geminiKey="k" fetchFn={geminiReply('No dates.')} />)
    await say('cheese sometime')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini to read it' }))
    expect(await screen.findByText('Gemini could not find any dates in that. Try again with one food and its date at a time.')).toBeTruthy()
  })
})
