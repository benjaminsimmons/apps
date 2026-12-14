// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MealRecipe } from '../src/menu/MealRecipe.tsx'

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
})
