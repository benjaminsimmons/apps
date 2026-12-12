// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SUGGEST_CAUTION, SUGGEST_NO_KEY, SUGGEST_WRITE_FIRST, SuggestMeals, type SuggestMealsProps } from '../src/menu/SuggestMeals.tsx'
import type { SuggestedMeal } from '../src/menu/suggest.ts'

const CURRY: SuggestedMeal = { name: 'Lamb curry', ingredients: [
  { name: 'Lamb', amount: '500 g', shop: 'ALDI', aisle: 'meat' },
  { name: 'Rice', amount: '', shop: '', aisle: 'pantry' },
] }
const SOUP: SuggestedMeal = { name: 'Leek soup', ingredients: [{ name: 'Leeks', amount: '3', shop: 'Coles', aisle: 'veg' }] }
const props = (extra: Partial<SuggestMealsProps> = {}): SuggestMealsProps => ({
  suggest: vi.fn(async (): Promise<SuggestedMeal[]> => [CURRY, SOUP]), onAdd: vi.fn((): boolean => true), ...extra,
})
const open = async () => { await userEvent.click(screen.getByText('Suggest meals with Gemini')) }

describe('SuggestMeals', () => {
  it('panel', () => {
    const { container } = render(<SuggestMeals {...props()} />)
    const details = container.querySelector('details.draft-plan')
    expect(details?.querySelector('summary')?.textContent).toBe('Suggest meals with Gemini')
    expect(details?.querySelector('p.hint')?.textContent).toBe(SUGGEST_CAUTION)
    const box = screen.getByLabelText('What would you like?')
    expect(box.tagName).toBe('TEXTAREA')
    expect(box.id).toBe('suggest-text')
    expect(box.closest('div.field')).toBeTruthy()
  })
  it('no-key', () => {
    render(<SuggestMeals {...props({ suggest: null })} />)
    expect(screen.getByText(SUGGEST_NO_KEY)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ask Gemini', hidden: true })).toBeNull()
  })
  it('ask', async () => {
    const suggest = vi.fn(async (): Promise<SuggestedMeal[]> => [CURRY])
    render(<SuggestMeals {...props({ suggest })} />)
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(suggest).not.toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toBe(SUGGEST_WRITE_FIRST)
    await userEvent.type(screen.getByLabelText('What would you like?'), 'curry night')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(suggest).toHaveBeenCalledWith('curry night')
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Lamb curry' })).toBeTruthy())
    suggest.mockImplementationOnce(async () => [SOUP])
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Leek soup' })).toBeTruthy())
    expect(screen.queryByRole('heading', { name: 'Lamb curry' })).toBeNull()
  })
  it('ask-fails', async () => {
    let finish: (m: SuggestedMeal[]) => void = () => undefined
    const slow = vi.fn(() => new Promise<SuggestedMeal[]>((resolve) => { finish = resolve }))
    const { unmount } = render(<SuggestMeals {...props({ suggest: slow })} />)
    await open()
    await userEvent.type(screen.getByLabelText('What would you like?'), 'fish')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect((screen.getByRole('button', { name: 'Asking…' }) as HTMLButtonElement).disabled).toBe(true)
    finish([])
    await waitFor(() => expect(screen.getByRole('button', { name: 'Ask Gemini' })).toBeTruthy())
    unmount()
    render(<SuggestMeals {...props({ suggest: vi.fn(async (): Promise<SuggestedMeal[]> => { throw new Error('Gemini is busy.') }) })} />)
    await open()
    await userEvent.type(screen.getByLabelText('What would you like?'), 'fish')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Gemini is busy.'))
  })
  it('results', async () => {
    const { container } = render(<SuggestMeals {...props()} />)
    await open()
    await userEvent.type(screen.getByLabelText('What would you like?'), 'ideas')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await waitFor(() => expect(container.querySelector('div.draft-result')).toBeTruthy())
    expect(Array.from(container.querySelectorAll('div.draft-result h2')).map((h) => h.textContent)).toEqual(['Lamb curry', 'Leek soup'])
    expect(Array.from(container.querySelectorAll('ul.draft-items li')).map((li) => li.textContent)).toEqual([
      'Lamb (500 g) · Meat · ALDI', 'Rice · Pantry', 'Leeks (3) · Fruit and veg · Coles',
    ])
    expect(screen.getByRole('button', { name: 'Add Lamb curry' }).getAttribute('type')).toBe('button')
    expect(screen.getByRole('button', { name: 'Add Leek soup' })).toBeTruthy()
  })
  it('add', async () => {
    const onAdd = vi.fn((meal: SuggestedMeal): boolean => meal.name === 'Lamb curry')
    render(<SuggestMeals {...props({ onAdd })} />)
    await open()
    await userEvent.type(screen.getByLabelText('What would you like?'), 'ideas')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Add Lamb curry' }))
    expect(onAdd).toHaveBeenCalledWith(CURRY)
    expect(screen.queryByRole('button', { name: 'Add Lamb curry' })).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('Added to your meals.')
    await userEvent.click(screen.getByRole('button', { name: 'Add Leek soup' }))
    expect(screen.getByRole('button', { name: 'Add Leek soup' })).toBeTruthy()
  })
})
