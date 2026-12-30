// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MealRecipe } from '../src/menu/MealRecipe.tsx'
import type { RecipeReply } from '../src/menu/recipe.ts'
import type { IngredientInput } from '../src/menu/ingredients.ts'

const only = (method: string): RecipeReply => ({ method, ingredients: [] })

describe('MealRecipe', () => {
  it('section and read', () => {
    const { container } = render(<MealRecipe recipe={'Heat the oven.\nTop the bases.'} onSave={() => true} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Recipe' }).id).toBe('recipe-title')
    expect(container.querySelector('section.recipe')?.getAttribute('aria-labelledby')).toBe('recipe-title')
    expect(container.querySelector('.recipe-text')?.textContent).toBe('Heat the oven.\nTop the bases.')
    expect((container.querySelector('.recipe-text') as HTMLElement).style.whiteSpace).toBe('pre-wrap')
    expect(screen.getByRole('button', { name: 'Change recipe' })).toBeTruthy()
  })
  it('empty', () => {
    render(<MealRecipe recipe={undefined} onSave={() => true} />)
    expect(screen.getByText('No recipe yet.').className).toBe('empty')
    expect(screen.getByRole('button', { name: 'Add a recipe' })).toBeTruthy()
  })
  it('edit', async () => {
    const onSave = vi.fn(() => true)
    render(<MealRecipe recipe="Old" onSave={onSave} />)
    await userEvent.click(screen.getByRole('button', { name: 'Change recipe' }))
    const box = screen.getByLabelText('Recipe', { selector: '#recipe-input' }) as HTMLTextAreaElement
    expect(box.value).toBe('Old')
    await userEvent.clear(box)
    await userEvent.type(box, 'New{Enter}way')
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    expect(onSave).toHaveBeenCalledWith('New\nway')
    expect(screen.queryByLabelText('Recipe', { selector: '#recipe-input' })).toBeNull()
  })
  it('edit: a refused save stays in the form, and Cancel saves nothing', async () => {
    const onSave = vi.fn(() => false)
    render(<MealRecipe recipe={undefined} onSave={onSave} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    await userEvent.type(screen.getByLabelText('Recipe', { selector: '#recipe-input' }), 'Too long')
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    expect(screen.getByLabelText('Recipe', { selector: '#recipe-input' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByLabelText('Recipe', { selector: '#recipe-input' })).toBeNull()
    expect(onSave).toHaveBeenCalledTimes(1)
  })
  it('write', async () => {
    const onSave = vi.fn(() => true)
    let finish: (reply: RecipeReply) => void = () => {}
    const write = vi.fn(() => new Promise<RecipeReply>((resolve) => { finish = resolve }))
    render(<MealRecipe recipe="Old way" onSave={onSave} write={write} />)
    await userEvent.click(screen.getByRole('button', { name: 'Change recipe' }))
    const button = screen.getByRole('button', { name: 'Write with Gemini' })
    expect(button.className).toBe('secondary')
    await userEvent.click(button)
    expect(write).toHaveBeenCalledTimes(1)
    const busy = screen.getByRole('button', { name: 'Writing…' }) as HTMLButtonElement
    expect(busy.disabled).toBe(true)
    await act(async () => { finish(only('1. Heat the oven.\n2. Bake.')) })
    const box = screen.getByLabelText('Recipe', { selector: '#recipe-input' }) as HTMLTextAreaElement
    expect(box.value).toBe('1. Heat the oven.\n2. Bake.')
    expect(onSave).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    expect(onSave).toHaveBeenCalledWith('1. Heat the oven.\n2. Bake.')
  })
  it('write: a failure shows its message and keeps the text', async () => {
    const write = vi.fn((): Promise<RecipeReply> => Promise.reject(new Error('Gemini did not write a recipe. Try again.')))
    render(<MealRecipe recipe={undefined} onSave={() => true} write={write} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    await userEvent.type(screen.getByLabelText('Recipe', { selector: '#recipe-input' }), 'Mine')
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Gemini did not write a recipe. Try again.')
    expect((screen.getByLabelText('Recipe', { selector: '#recipe-input' }) as HTMLTextAreaElement).value).toBe('Mine')
    expect((screen.getByRole('button', { name: 'Write with Gemini' }) as HTMLButtonElement).disabled).toBe(false)
  })
  it('write: no button without Gemini', async () => {
    const { rerender } = render(<MealRecipe recipe="Old" onSave={() => true} />)
    await userEvent.click(screen.getByRole('button', { name: 'Change recipe' }))
    expect(screen.queryByRole('button', { name: 'Write with Gemini' })).toBeNull()
    rerender(<MealRecipe recipe="Old" onSave={() => true} write={null} />)
    expect(screen.queryByRole('button', { name: 'Write with Gemini' })).toBeNull()
  })
  it('offer', async () => {
    const onSave = vi.fn(() => true)
    const onAddIngredients = vi.fn((items: IngredientInput[]) => { void items })
    const reply: RecipeReply = {
      method: '1. Heat the oven.',
      ingredients: [
        { name: 'Mozzarella', amount: '200 g', shop: '', aisle: 'dairy' },
        { name: 'Tomato paste', amount: '', shop: '', aisle: 'pantry' },
        { name: 'Olives', amount: '1 jar', shop: '', aisle: 'pantry' },
      ],
    }
    const { container } = render(<MealRecipe recipe={undefined} onSave={onSave} write={() => Promise.resolve(reply)} onAddIngredients={onAddIngredients} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    expect(container.querySelector('fieldset.add-ingredients')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    const set = await screen.findByRole('group', { name: 'Add these ingredients' })
    expect(set.className).toBe('add-ingredients')
    expect((screen.getByLabelText('Recipe', { selector: '#recipe-input' }) as HTMLTextAreaElement).value).toBe('1. Heat the oven.')
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[]
    expect(boxes.map((b) => b.checked)).toEqual([true, true, true])
    expect(screen.getByLabelText('Mozzarella (200 g)')).toBeTruthy()
    expect(screen.getByLabelText('Tomato paste')).toBeTruthy()
    await userEvent.click(screen.getByLabelText('Tomato paste'))
    expect(onAddIngredients).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    expect(onSave).toHaveBeenCalledWith('1. Heat the oven.')
    expect(onAddIngredients).toHaveBeenCalledTimes(1)
    expect(onAddIngredients).toHaveBeenCalledWith([reply.ingredients[0], reply.ingredients[2]])
    expect(container.querySelector('fieldset.add-ingredients')).toBeNull()
  })
  it('offer: nothing ticked adds nothing, a refused save keeps the offer, and Cancel drops it', async () => {
    const onAddIngredients = vi.fn((items: IngredientInput[]) => { void items })
    const onSave = vi.fn(() => false)
    const reply: RecipeReply = { method: 'Bake.', ingredients: [{ name: 'Salt', amount: '', shop: '', aisle: 'pantry' }] }
    const { container, rerender } = render(<MealRecipe recipe={undefined} onSave={onSave} write={() => Promise.resolve(reply)} onAddIngredients={onAddIngredients} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    await screen.findByRole('group', { name: 'Add these ingredients' })
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    expect(screen.getByRole('group', { name: 'Add these ingredients' })).toBeTruthy()
    expect(onAddIngredients).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    expect(container.querySelector('fieldset.add-ingredients')).toBeNull()
    const saved = vi.fn(() => true)
    rerender(<MealRecipe recipe={undefined} onSave={saved} write={() => Promise.resolve(reply)} onAddIngredients={onAddIngredients} />)
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    await userEvent.click(await screen.findByLabelText('Salt'))
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    expect(saved).toHaveBeenCalledWith('Bake.')
    expect(onAddIngredients).not.toHaveBeenCalled()
  })
})
