// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MealEditor, type MealEditorProps } from '../src/menu/MealEditor.tsx'
import { sampleMeal, sampleMeals } from './menu-fixtures.ts'

const spag = sampleMeals()[0]
const props = (extra: Partial<MealEditorProps> = {}): MealEditorProps => ({
  meal: spag, shops: ['ALDI', 'Coles'], onAdd: vi.fn(() => true), onUpdate: vi.fn(() => true), onDelete: vi.fn(), ...extra,
})

describe('MealEditor', () => {
  it('section', () => {
    const { container } = render(<MealEditor {...props()} />)
    expect(container.querySelector('section.meal')?.getAttribute('aria-labelledby')).toBe('view-title')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Spaghetti bolognese')
    expect(screen.getByRole('link', { name: 'All meals' }).getAttribute('href')).toBe('#/menu/meals')
    expect(screen.getByRole('link', { name: 'All meals' }).parentElement?.className).toBe('subtitle')
  })
  it('list', async () => {
    const p = props()
    const { container, unmount } = render(<MealEditor {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Ingredients' })).toBeTruthy()
    const rows = Array.from(container.querySelectorAll('ul.ingredients > li'))
    expect(rows.map((r) => r.querySelector('.name')?.textContent)).toEqual(['Beef mince', 'Spaghetti', 'Tinned tomatoes'])
    expect(rows[0].querySelector('.facts')?.textContent).toBe('500 g · ALDI · Meat')
    const del = screen.getByRole('button', { name: 'Delete Spaghetti' })
    expect(del.className).toBe('secondary')
    await userEvent.click(del)
    expect(p.onDelete).toHaveBeenCalledWith('s2')
    unmount()
    render(<MealEditor {...props({ meal: sampleMeal('new', 'Tacos', []) })} />)
    expect(screen.getByText('No ingredients yet. Add what this meal needs below.').className).toBe('empty')
  })
  it('change', async () => {
    const onUpdate = vi.fn(() => false)
    const { rerender } = render(<MealEditor {...props({ onUpdate })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Change Spaghetti' }))
    const name = screen.getByLabelText('Ingredient', { selector: '#edit-ingredient-name' }) as HTMLInputElement
    expect(name.value).toBe('Spaghetti')
    expect(screen.queryByRole('button', { name: 'Change Beef mince' })).toBeTruthy()
    await userEvent.clear(name)
    await userEvent.type(name, 'Penne')
    await userEvent.click(screen.getByRole('button', { name: 'Save ingredient' }))
    expect(onUpdate).toHaveBeenCalledWith('s2', { name: 'Penne', amount: '1 packet', shop: 'ALDI', aisle: 'pantry' })
    expect(screen.getByRole('button', { name: 'Save ingredient' })).toBeTruthy()
    const ok = vi.fn(() => true)
    rerender(<MealEditor {...props({ onUpdate: ok })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Save ingredient' }))
    expect(ok).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: 'Save ingredient' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Change Beef mince' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('button', { name: 'Save ingredient' })).toBeNull()
    expect(ok).toHaveBeenCalledTimes(1)
  })
  it('add', async () => {
    const onAdd = vi.fn(() => true)
    render(<MealEditor {...props({ onAdd })} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Add an ingredient' })).toBeTruthy()
    const name = screen.getByLabelText('Ingredient', { selector: '#new-ingredient-name' }) as HTMLInputElement
    await userEvent.type(name, 'Onion')
    await userEvent.click(screen.getByRole('button', { name: 'Add ingredient' }))
    expect(onAdd).toHaveBeenCalledWith({ name: 'Onion', amount: '', shop: '', aisle: 'veg' })
    expect(name.value).toBe('')
  })
  it('children', () => {
    const { container } = render(<MealEditor {...props()}><p className="extra">Options</p></MealEditor>)
    expect(container.querySelector('section.meal')?.lastElementChild?.className).toBe('extra')
  })
  it('top', () => {
    const { container } = render(<MealEditor {...props()} top={<section className="recipe">Recipe</section>}><p className="extra">Options</p></MealEditor>)
    const kids = [...(container.querySelector('section.meal')?.children ?? [])]
    const recipe = kids.findIndex((k) => k.className === 'recipe')
    const ingredients = kids.findIndex((k) => k.tagName === 'H2' && k.textContent === 'Ingredients')
    expect(recipe).toBeGreaterThan(0)
    expect(recipe).toBeLessThan(ingredients)
    expect(kids[kids.length - 1].className).toBe('extra')
  })
  it('clash', () => {
    const { container, rerender } = render(<MealEditor {...props()} clashes={['onion', 'peanuts']} />)
    const note = screen.getByRole('note')
    expect(note.className).toBe('clash')
    expect(note.textContent).toBe('Clashes with your food preferences: onion, peanuts.')
    expect(note.previousElementSibling?.className).toBe('subtitle')
    rerender(<MealEditor {...props()} clashes={[]} />)
    expect(container.querySelector('.clash')).toBeNull()
    rerender(<MealEditor {...props()} />)
    expect(container.querySelector('.clash')).toBeNull()
  })
})
