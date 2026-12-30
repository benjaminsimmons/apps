// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MealPage, type MealPageProps } from '../src/menu/MealPage.tsx'
import type { MenuData } from '../src/menu/types.ts'
import { geminiReply } from './gemini-reply.ts'
import { sampleData } from './menu-fixtures.ts'
import { usePageData } from './menu-page-data.ts'

const from = sampleData()
function Page({ id, onData, ...rest }: { id: string; onData?: (d: MenuData) => void } & Partial<MealPageProps>) {
  const { data, actions } = usePageData(from, onData)
  return <MealPage data={data} meal={data.meals.find((m) => m.id === id) ?? null} actions={actions} geminiKey="" fetchFn={geminiReply('')}
    onDeleted={() => undefined} onCopied={() => undefined} {...rest} />
}
const pizza = (d: MenuData | undefined) => d?.meals.find((m) => m.id === 'pizza')

describe('MealPage', () => {
  it('missing', () => {
    render(<Page id="gone" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Meal not found' })).toBeTruthy()
    expect(screen.getByText('This meal no longer exists.')).toBeTruthy()
  })
  it('ingredients', async () => {
    const onData = vi.fn<(d: MenuData) => void>()
    render(<Page id="pizza" onData={onData} />)
    await userEvent.type(screen.getByLabelText('Ingredient', { selector: '#new-ingredient-name' }), 'Ham')
    await userEvent.click(screen.getByRole('button', { name: 'Add ingredient' }))
    expect(pizza(onData.mock.lastCall?.[0])?.ingredients.at(-1)?.name).toBe('Ham')
    await userEvent.click(screen.getByRole('button', { name: 'Delete Cheese' }))
    expect(pizza(onData.mock.lastCall?.[0])?.ingredients.map((i) => i.name)).toEqual(['Pizza bases', 'Ham'])
  })
  it('recipe', async () => {
    const r = render(<Page id="pizza" />)
    await userEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    expect(screen.queryByRole('button', { name: 'Write with Gemini' })).toBeNull()
    r.unmount()
    const onData = vi.fn<(d: MenuData) => void>()
    const reply = JSON.stringify({ ingredients: [{ name: 'pizza bases', amount: '2', aisle: 'bakery' }, { name: 'Mozzarella', amount: '200 g', aisle: 'dairy' }], method: ['1. Bake.'] })
    render(<Page id="pizza" onData={onData} geminiKey="k" fetchFn={geminiReply(reply)} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    await screen.findByText('Mozzarella (200 g)')
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    expect(pizza(onData.mock.lastCall?.[0])?.recipe).toBe('1. Bake.')
    expect(pizza(onData.mock.lastCall?.[0])?.ingredients.map((i) => i.name)).toEqual(['Pizza bases', 'Cheese', 'Mozzarella'])
  })
  it('delete', async () => {
    const onDeleted = vi.fn()
    const onData = vi.fn<(d: MenuData) => void>()
    render(<Page id="pizza" onData={onData} onDeleted={onDeleted} />)
    await userEvent.click(screen.getByText('Meal options'))
    await userEvent.click(screen.getByRole('button', { name: 'Delete meal' }))
    expect(onDeleted).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this meal' }))
    expect(onDeleted).toHaveBeenCalledTimes(1)
    expect(pizza(onData.mock.lastCall?.[0])?.deleted).toBe(true)
  })
})
