// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MealsPage, type MealsPageProps } from '../src/menu/MealsPage.tsx'
import type { MenuData } from '../src/menu/types.ts'
import { geminiReply } from './gemini-reply.ts'
import { sampleData } from './menu-fixtures.ts'
import { usePageData } from './menu-page-data.ts'

const from = sampleData()
function Page({ onData, ...rest }: { onData?: (d: MenuData) => void } & Partial<MealsPageProps>) {
  const { data, actions } = usePageData(from, onData)
  return <MealsPage data={data} actions={actions} today="2027-01-04" geminiKey="" fetchFn={geminiReply('')} onMade={() => undefined} {...rest} />
}

describe('MealsPage', () => {
  it('add', async () => {
    const onMade = vi.fn()
    const onData = vi.fn<(d: MenuData) => void>()
    render(<Page onData={onData} onMade={onMade} />)
    await userEvent.type(screen.getByLabelText('New meal'), 'Tacos')
    await userEvent.click(screen.getByRole('button', { name: 'Add meal' }))
    const made = onData.mock.lastCall?.[0].meals.at(-1)
    expect(made?.name).toBe('Tacos')
    expect(onMade).toHaveBeenCalledExactlyOnceWith(made?.id)
  })
  it('suggest', async () => {
    const onMade = vi.fn()
    const onData = vi.fn<(d: MenuData) => void>()
    const reply = '[{"name":"Lamb curry","ingredients":[{"name":"Lamb","amount":"500 g","shop":"aldi","aisle":"meat"}]}]'
    const asked: string[] = []
    render(<Page onData={onData} onMade={onMade} geminiKey="k" fetchFn={geminiReply(reply, asked)} />)
    await userEvent.click(screen.getByText('Suggest meals with Gemini'))
    await userEvent.type(screen.getByLabelText('What would you like?'), 'curry night')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Add Lamb curry' }))
    expect(onData.mock.lastCall?.[0].meals.at(-1)?.name).toBe('Lamb curry')
    expect(asked[0]).toContain('curry night')
    expect(onMade).not.toHaveBeenCalled()
  })
  it('suggest-nothing', async () => {
    const r = render(<Page />)
    expect(screen.getByText('To get ideas from Gemini, add your own Gemini key in Settings.')).toBeTruthy()
    r.unmount()
    render(<Page geminiKey="k" fetchFn={geminiReply('Sorry, no ideas.')} />)
    await userEvent.click(screen.getByText('Suggest meals with Gemini'))
    await userEvent.type(screen.getByLabelText('What would you like?'), 'anything')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(await screen.findByText('Gemini did not suggest any new meals. Try asking another way.')).toBeTruthy()
  })
})
