// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { IngredientForm, type IngredientFormProps } from '../src/menu/IngredientForm.tsx'
import type { IngredientInput } from '../src/menu/ingredients.ts'

const START: IngredientInput = { name: '', amount: '', shop: '', aisle: 'veg' }
const props = (extra: Partial<IngredientFormProps> = {}): IngredientFormProps => ({
  idPrefix: 'new-ingredient', start: START, shops: ['ALDI', 'Coles'], submitLabel: 'Add ingredient', onSave: vi.fn(() => true), resetOnSave: true, ...extra,
})
const box = (label: string): HTMLInputElement => screen.getByLabelText(label) as HTMLInputElement

describe('IngredientForm', () => {
  it('form', () => {
    const { container } = render(<IngredientForm {...props()} />)
    const form = container.querySelector('form.ingredient-form')
    expect(form?.querySelectorAll(':scope > div.field')).toHaveLength(4)
    const button = screen.getByRole('button', { name: 'Add ingredient' })
    expect(button.getAttribute('type')).toBe('submit')
    expect(form?.lastElementChild).toBe(button)
  })
  it('fields', () => {
    const { container } = render(<IngredientForm {...props({ start: { name: 'Beef mince', amount: '500 g', shop: 'ALDI', aisle: 'meat' } })} />)
    expect(box('Ingredient').id).toBe('new-ingredient-name')
    expect(box('Ingredient').value).toBe('Beef mince')
    expect(box('Amount').value).toBe('500 g')
    expect(box('Shop').getAttribute('list')).toBe('new-ingredient-shops')
    expect(box('Shop').value).toBe('ALDI')
    expect(Array.from(container.querySelectorAll('datalist#new-ingredient-shops option')).map((o) => o.getAttribute('value'))).toEqual(['ALDI', 'Coles'])
    const aisle = screen.getByLabelText('Aisle') as HTMLSelectElement
    expect(aisle.value).toBe('meat')
    expect(Array.from(aisle.options).map((o) => o.textContent)).toEqual(['Fruit and veg', 'Bakery', 'Meat', 'Fish', 'Dairy and eggs', 'Pantry', 'Frozen', 'Other'])
    expect(container.querySelector('[required]')).toBeNull()
  })
  it('save', async () => {
    const onSave = vi.fn(() => true)
    render(<IngredientForm {...props({ onSave })} />)
    await userEvent.type(box('Ingredient'), 'Chicken thighs')
    await userEvent.type(box('Amount'), '600 g')
    await userEvent.type(box('Shop'), 'Coles')
    await userEvent.selectOptions(screen.getByLabelText('Aisle'), 'meat')
    await userEvent.click(screen.getByRole('button', { name: 'Add ingredient' }))
    expect(onSave).toHaveBeenCalledWith({ name: 'Chicken thighs', amount: '600 g', shop: 'Coles', aisle: 'meat' })
    expect(box('Ingredient').value).toBe('')
    expect((screen.getByLabelText('Aisle') as HTMLSelectElement).value).toBe('veg')
  })
  it('keep', async () => {
    render(<IngredientForm {...props({ onSave: vi.fn(() => false) })} />)
    await userEvent.type(box('Ingredient'), 'Rice{Enter}')
    expect(box('Ingredient').value).toBe('Rice')
    const { unmount } = render(<IngredientForm {...props({ idPrefix: 'edit', onSave: vi.fn(() => true), resetOnSave: false })} />)
    await userEvent.type(screen.getAllByLabelText('Ingredient')[1], 'Pasta{Enter}')
    expect((screen.getAllByLabelText('Ingredient')[1] as HTMLInputElement).value).toBe('Pasta')
    unmount()
  })
})
