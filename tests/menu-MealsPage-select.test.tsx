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
const tick = async (name: RegExp): Promise<void> => { await userEvent.click(screen.getByRole('checkbox', { name })) }

describe('MealsPage: ticking meals', () => {
  it('select: make inactive, then active again', async () => {
    const onData = vi.fn<(d: MenuData) => void>()
    render(<Page onData={onData} />)
    await userEvent.click(screen.getByRole('button', { name: 'Select meals' }))
    await tick(/^Homemade pizza/)
    await tick(/^Spaghetti bolognese/)
    await userEvent.click(screen.getByRole('button', { name: 'Make inactive' }))
    const after = onData.mock.lastCall?.[0]
    expect(after?.meals.filter((m) => m.inactive === true).map((m) => m.id).sort()).toEqual(['pizza', 'spag'])
    expect(after?.weeks[0].mealIds).toEqual(['stirfry', 'salad', 'fish'])
    expect(screen.getByRole('status').textContent).toBe('2 meals made inactive.')
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'inactive')
    await tick(/^Homemade pizza/)
    await userEvent.click(screen.getByRole('button', { name: 'Make active' }))
    const back = onData.mock.lastCall?.[0].meals.find((m) => m.id === 'pizza')
    expect(back !== undefined && 'inactive' in back).toBe(false)
  })
  it('select: delete after confirming', async () => {
    const onData = vi.fn<(d: MenuData) => void>()
    render(<Page onData={onData} />)
    await userEvent.click(screen.getByRole('button', { name: 'Select meals' }))
    await tick(/^Fish and chips/)
    await tick(/^Chicken salad/)
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onData).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete 2 meals' }))
    const after = onData.mock.lastCall?.[0]
    expect(after?.meals.filter((m) => m.deleted === true).map((m) => m.id).sort()).toEqual(['fish', 'salad'])
    expect(onData).toHaveBeenCalledOnce()
    expect(screen.queryByRole('checkbox', { name: /^Fish and chips/ })).toBeNull()
  })
})
