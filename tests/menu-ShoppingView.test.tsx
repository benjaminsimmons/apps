// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { COPIED, COPY_FAILED, ShoppingView } from '../src/menu/ShoppingView.tsx'
import { shoppingList, shoppingText } from '../src/menu/shopping.ts'
import { sampleData } from './menu-fixtures.ts'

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
    expect(button.nextElementSibling).toBe(screen.getByRole('status'))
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
    expect(chicken?.querySelector('.amount')?.textContent).toBe('600 g + 400 g')
    expect(chicken?.querySelector('.for')?.textContent).toBe('Chicken stir-fry, Chicken salad')
    const rice = Array.from(container.querySelectorAll('ul.shopping-items > li')).find((li) => li.querySelector('.name')?.textContent === 'Rice')
    expect(rice?.querySelector('.amount')).toBeNull()
  })
})
