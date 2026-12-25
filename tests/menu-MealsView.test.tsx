// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MealsView, type MealsViewProps } from '../src/menu/MealsView.tsx'
import { ing, sampleMeal, sampleMeals } from './menu-fixtures.ts'
import type { Meal } from '../src/menu/types.ts'

const props = (extra: Partial<MealsViewProps> = {}): MealsViewProps => ({ meals: sampleMeals(), onAdd: vi.fn(() => true), suggest: null, onAddSuggested: vi.fn(() => true), ...extra })

describe('MealsView', () => {
  it('heading', () => {
    render(<MealsView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Meals' }).id).toBe('view-title')
    expect(screen.getByText(/^Your meals, each with what it needs\./).className).toBe('subtitle')
  })
  it('add', async () => {
    const p = props()
    const { container, unmount } = render(<MealsView {...p} />)
    expect(container.querySelector('form.add-meal .field.grow #new-meal')).toBeTruthy()
    const box = screen.getByLabelText('New meal') as HTMLInputElement
    await userEvent.type(box, 'Tacos')
    await userEvent.click(screen.getByRole('button', { name: 'Add meal' }))
    expect(p.onAdd).toHaveBeenCalledWith('Tacos')
    expect(box.value).toBe('')
    unmount()
    render(<MealsView {...props({ onAdd: vi.fn(() => false) })} />)
    await userEvent.type(screen.getByLabelText('New meal'), 'Tacos{Enter}')
    expect((screen.getByLabelText('New meal') as HTMLInputElement).value).toBe('Tacos')
  })
  it('favourites', async () => {
    const onFavourite = vi.fn()
    const meals = sampleMeals().map((m) => (m.id === 'pizza' ? { ...m, favourite: true } : m))
    const { container, rerender } = render(<MealsView {...props({ meals, onFavourite })} />)
    const star = screen.getByRole('button', { name: 'Favourite: Homemade pizza' })
    expect(star.getAttribute('aria-pressed')).toBe('true')
    expect(star.className).toBe('fav')
    expect(star.textContent).toBe('★')
    const plain = screen.getByRole('button', { name: 'Favourite: Spaghetti bolognese' })
    expect(plain.getAttribute('aria-pressed')).toBe('false')
    expect(plain.textContent).toBe('☆')
    expect(container.querySelector('.meal-list li > a + button.fav')).toBeTruthy()
    await userEvent.click(star)
    expect(onFavourite).toHaveBeenCalledWith('pizza', false)
    await userEvent.click(plain)
    expect(onFavourite).toHaveBeenCalledWith('spag', true)
    const only = screen.getByLabelText('Only favourites') as HTMLInputElement
    expect(only.checked).toBe(false)
    await userEvent.click(only)
    expect(Array.from(container.querySelectorAll('.meal-list .name')).map((n) => n.textContent)).toEqual(['Homemade pizza'])
    await userEvent.click(only)
    expect(container.querySelectorAll('.meal-list li')).toHaveLength(meals.length)
    rerender(<MealsView {...props({ onFavourite })} />)
    expect(screen.queryByLabelText('Only favourites'), 'no favourites: no filter').toBeNull()
    rerender(<MealsView {...props()} />)
    expect(container.querySelector('button.fav'), 'no handler: no stars').toBeNull()
  })
  it('suggest', async () => {
    const curry = { name: 'Lamb curry', ingredients: [{ name: 'Lamb', amount: '', shop: '', aisle: 'meat' as const }] }
    const onAddSuggested = vi.fn(() => true)
    const { container } = render(<MealsView {...props({ suggest: async () => [curry], onAddSuggested })} />)
    expect(container.querySelector('form.add-meal + details.draft-plan')).toBeTruthy()
    await userEvent.click(screen.getByText('Suggest meals with Gemini'))
    await userEvent.type(screen.getByLabelText('What would you like?'), 'curry')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Add Lamb curry' }))
    expect(onAddSuggested).toHaveBeenCalledWith(curry)
  })
  it('empty', () => {
    const { container } = render(<MealsView {...props({ meals: [] })} />)
    expect(screen.getByText('No meals yet. Add your first one above.').className).toBe('empty')
    expect(container.querySelector('ul')).toBeNull()
  })
  it('list', () => {
    const meals = [sampleMeal('a b', 'Tacos', [ing('t1', 'Taco shells', '', '', 'pantry')]), ...sampleMeals().slice(3)]
    const { container } = render(<MealsView {...props({ meals })} />)
    const links = Array.from(container.querySelectorAll('ul.meal-list > li > a'))
    expect(links.map((a) => a.querySelector('.name')?.textContent)).toEqual(['Tacos', 'Fish and chips', 'Homemade pizza'])
    expect(links.map((a) => a.querySelector('.count')?.textContent)).toEqual(['1 ingredient', '2 ingredients', '2 ingredients'])
    expect(links[0].getAttribute('href')).toBe('#/menu/meal/a%20b')
    expect(links[1].getAttribute('href')).toBe('#/menu/meal/fish')
  })
  it('clash', () => {
    const meals = sampleMeals()
    const { container, rerender } = render(<MealsView {...props({ meals, clashes: (m: Meal) => (m.id === meals[0].id ? ['onion', 'garlic'] : []) })} />)
    const marks = container.querySelectorAll('ul.meal-list .clash')
    expect(marks).toHaveLength(1)
    expect(marks[0].textContent).toBe('Clashes with: onion, garlic')
    expect(marks[0].closest('a')?.getAttribute('href')).toBe('#/menu/meal/' + encodeURIComponent(meals[0].id))
    rerender(<MealsView {...props({ meals })} />)
    expect(container.querySelector('.clash')).toBeNull()
  })
})
