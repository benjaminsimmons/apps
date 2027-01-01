// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { COPIED, COPY_FAILED, ShoppingView } from '../src/menu/ShoppingView.tsx'
import { haveList, shoppingList, shoppingText } from '../src/menu/shopping.ts'
import type { Extra, MenuData } from '../src/menu/types.ts'
import { sampleData, sampleWeek } from './menu-fixtures.ts'

const groups = shoppingList(sampleData())
afterEach(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }) })

describe('ShoppingView', () => {
  it('heading', () => {
    render(<ShoppingView groups={groups} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Shopping list' }).id).toBe('view-title')
  })
  it('empty', () => {
    const { container } = render(<ShoppingView groups={[]} />)
    expect(container.querySelector('p.empty')?.textContent).toBe("Nothing to buy yet. Pick this week's meals first.")
    expect(screen.getByRole('link', { name: "Pick this week's meals" }).getAttribute('href')).toBe('#/menu/pick')
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('copy', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const { unmount } = render(<ShoppingView groups={groups} />)
    const button = screen.getByRole('button', { name: 'Copy list' })
    await userEvent.click(button)
    expect(writeText).toHaveBeenCalledWith(shoppingText(groups))
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe(COPIED))
    expect(button.parentElement?.nextElementSibling).toBe(screen.getByRole('status'))
    unmount()
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    render(<ShoppingView groups={groups} />)
    await userEvent.click(screen.getByRole('button', { name: 'Copy list' }))
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe(COPY_FAILED))
  })
  it('shops', () => {
    const { container } = render(<ShoppingView groups={groups} />)
    const shops = Array.from(container.querySelectorAll('section.shop'))
    expect(shops.map((s) => s.querySelector('h2')?.textContent)).toEqual(['ALDI', 'Coles'])
    expect(shops[1].getAttribute('aria-labelledby')).toBe('shop-1')
    expect(shops[1].querySelector('h2')?.id).toBe('shop-1')
  })
  it('aisles', () => {
    const { container } = render(<ShoppingView groups={groups} />)
    const coles = container.querySelectorAll('section.shop')[1]
    expect(Array.from(coles.querySelectorAll('h3')).map((h) => h.textContent)).toEqual(['Meat', 'Frozen'])
    const chicken = coles.querySelector('ul.shopping-items > li')
    expect(chicken?.querySelector('.name')?.textContent).toBe('Chicken thighs')
    expect(chicken?.querySelector('.amount')?.textContent).toBe('1000 g')
    expect(chicken?.querySelector('.for')?.textContent).toBe('Chicken stir-fry, Chicken salad')
    const rice = Array.from(container.querySelectorAll('ul.shopping-items > li')).find((li) => li.querySelector('.name')?.textContent === 'Rice')
    expect(rice?.querySelector('.amount')).toBeNull()
  })
  it('add', async () => {
    const milk: Extra = { id: 'e1', updatedAt: '2027-01-01T00:00:00.000Z', name: 'Milk', shop: 'ALDI', aisle: 'dairy' }
    const onAddExtra = vi.fn(() => true)
    const { container } = render(<ShoppingView groups={groups} extras={[milk]} shops={['ALDI', 'Coles']} onAddExtra={onAddExtra} />)
    expect([...container.querySelectorAll('#extra-names option')].map((o) => o.getAttribute('value'))).toEqual(['Milk'])
    expect([...container.querySelectorAll('#extra-shops option')].map((o) => o.getAttribute('value'))).toEqual(['ALDI', 'Coles'])
    const aisle = screen.getByLabelText('Aisle') as HTMLSelectElement
    expect(aisle.value).toBe('other')
    await userEvent.type(screen.getByLabelText('Add an item'), 'milk')
    expect((screen.getByLabelText('Shop') as HTMLInputElement).value).toBe('ALDI')
    expect(aisle.value).toBe('dairy')
    expect(container.querySelector('summary')?.textContent, 'what was filled in shows while folded').toMatch(/^Shop and aisle: ALDI, Dairy/)
    await userEvent.click(screen.getByRole('button', { name: 'Add to list' }))
    expect(onAddExtra).toHaveBeenCalledWith({ name: 'milk', shop: 'ALDI', aisle: 'dairy' })
    expect((screen.getByLabelText('Add an item') as HTMLInputElement).value).toBe('')
    await userEvent.type(screen.getByLabelText('Add an item'), 'Toilet paper')
    await userEvent.type(screen.getByLabelText('Shop'), 'Coles')
    await userEvent.selectOptions(aisle, 'other')
    await userEvent.click(screen.getByRole('button', { name: 'Add to list' }))
    expect(onAddExtra).toHaveBeenLastCalledWith({ name: 'Toilet paper', shop: 'Coles', aisle: 'other' })
    expect(screen.getByRole('link', { name: 'Change your saved extra items' }).getAttribute('href')).toBe('#/menu/extras')
  })
  it('add: no form without onAddExtra, and a refused add keeps the text', async () => {
    const { container, rerender } = render(<ShoppingView groups={groups} />)
    expect(container.querySelector('form.add-extra')).toBeNull()
    expect(screen.queryByRole('checkbox', { name: /^Have / })).toBeNull()
    rerender(<ShoppingView groups={groups} onAddExtra={() => false} />)
    await userEvent.type(screen.getByLabelText('Add an item'), 'Milk')
    await userEvent.click(screen.getByRole('button', { name: 'Add to list' }))
    expect((screen.getByLabelText('Add an item') as HTMLInputElement).value).toBe('Milk')
  })
  it('have-it and at-home', async () => {
    const d: MenuData = { ...sampleData(), extras: [{ id: 'e1', updatedAt: '2027-01-01T00:00:00.000Z', name: 'Milk', shop: 'ALDI', aisle: 'dairy' }],
      weeks: [sampleWeek({ extras: ['e1'], have: ['rice'] })] }
    const onHave = vi.fn()
    const onRemoveExtra = vi.fn()
    const { container } = render(<ShoppingView groups={shoppingList(d)} have={haveList(d)} onHave={onHave} onRemoveExtra={onRemoveExtra} />)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Have Broccoli' }))
    expect(onHave).toHaveBeenCalledWith('broccoli', true)
    expect(screen.queryByRole('button', { name: 'Remove Broccoli' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Remove Milk' }))
    expect(onRemoveExtra).toHaveBeenCalledWith('e1')
    const home = container.querySelector('section.have')
    expect(home?.getAttribute('aria-labelledby')).toBe('have-title')
    expect(screen.getByRole('heading', { level: 2, name: 'Ticked off' }).id).toBe('have-title')
    expect([...(home?.querySelectorAll('.name') ?? [])].map((e) => e.textContent)).toEqual(['Rice'])
    await userEvent.click(screen.getByRole('checkbox', { name: 'Put back Rice' }))
    expect(onHave).toHaveBeenLastCalledWith('rice', false)
    expect(container.querySelector('section.have')?.previousElementSibling?.className).toBe('shop')
  })
  it('empty: everything at home still shows the list', () => {
    const d: MenuData = { ...sampleData(), weeks: [sampleWeek({ mealIds: ['fish'], have: ['frozen fish fillet', 'oven chip'] })] }
    const { container } = render(<ShoppingView groups={shoppingList(d)} have={haveList(d)} onHave={() => {}} />)
    expect(shoppingList(d)).toEqual([])
    expect(container.querySelector('p.empty')).toBeNull()
    expect(container.querySelectorAll('section.have li')).toHaveLength(2)
  })
})
