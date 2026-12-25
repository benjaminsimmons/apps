// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FoodPrefs } from '../src/menu/FoodPrefs.tsx'
import { NO_PREFS } from '../src/menu/prefs.ts'

describe('FoodPrefs', () => {
  it('section', () => {
    const { container } = render(<FoodPrefs prefs={NO_PREFS} onSave={() => true} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Food preferences' }).id).toBe('prefs-title')
    expect(container.querySelector('section.food-prefs')?.getAttribute('aria-labelledby')).toBe('prefs-title')
    expect(screen.getByText(/^Gemini is told these when it suggests meals or writes a recipe/)).toBeTruthy()
  })
  it('fields', () => {
    render(<FoodPrefs prefs={{ avoid: ['onion', 'garlic'], allergies: ['peanuts'], level: 'advanced' }} onSave={() => true} />)
    expect((screen.getByLabelText("Foods we don't eat") as HTMLInputElement).value).toBe('onion, garlic')
    expect((screen.getByLabelText('Foods we don\'t eat') as HTMLInputElement).id).toBe('prefs-avoid')
    expect((screen.getByLabelText('Allergies') as HTMLInputElement).value).toBe('peanuts')
    const level = screen.getByLabelText('Recipe level') as HTMLSelectElement
    expect(level.id).toBe('prefs-level')
    expect(level.value).toBe('advanced')
    expect([...level.options].map((o) => o.value)).toEqual(['simple', 'normal', 'advanced'])
    expect(level.options[0].textContent).toBe('Simple: few ingredients and steps')
  })
  it('likes', async () => {
    const onSave = vi.fn(() => true)
    const { container, rerender } = render(<FoodPrefs prefs={NO_PREFS} onSave={onSave} />)
    const box = screen.getByLabelText('Preferences') as HTMLTextAreaElement
    expect(box.tagName).toBe('TEXTAREA')
    expect(box.id).toBe('prefs-likes')
    expect(box.value).toBe('')
    expect(box.getAttribute('aria-describedby')).toBe('prefs-likes-hint')
    expect(container.querySelector('#prefs-likes-hint')?.textContent).toBe('In your own words, for example: low carb or keto; we like beef, chicken, tuna and salmon; one protein and 3 veg.')
    expect(container.querySelector('.field:has(#prefs-allergies) + .field #prefs-likes'), 'after Allergies').toBeTruthy()
    await userEvent.type(box, 'Keto. One protein and 3 veg.')
    await userEvent.click(screen.getByRole('button', { name: 'Save preferences' }))
    expect(onSave).toHaveBeenCalledWith({ avoid: [], allergies: [], level: 'normal', likes: 'Keto. One protein and 3 veg.' })
    rerender(<FoodPrefs key="again" prefs={{ ...NO_PREFS, likes: 'salmon' }} onSave={onSave} />)
    expect((screen.getByLabelText('Preferences') as HTMLTextAreaElement).value).toBe('salmon')
  })
  it('save', async () => {
    const onSave = vi.fn(() => true)
    const { container } = render(<FoodPrefs prefs={NO_PREFS} onSave={onSave} />)
    await userEvent.type(screen.getByLabelText("Foods we don't eat"), 'lactose free, no onion')
    await userEvent.type(screen.getByLabelText('Allergies'), 'peanuts')
    await userEvent.selectOptions(screen.getByLabelText('Recipe level'), 'simple')
    await userEvent.click(screen.getByRole('button', { name: 'Save preferences' }))
    expect(onSave).toHaveBeenCalledWith({ avoid: ['lactose free', 'no onion'], allergies: ['peanuts'], level: 'simple', likes: '' })
    const note = container.querySelector('p.note')
    expect(note?.textContent).toBe('Preferences saved.')
    expect(note?.getAttribute('aria-live')).toBe('polite')
    await userEvent.type(screen.getByLabelText('Allergies'), ', eggs')
    expect(container.querySelector('p.note')).toBeNull()
  })
  it('save: refused', async () => {
    const { container } = render(<FoodPrefs prefs={NO_PREFS} onSave={() => false} />)
    await userEvent.click(screen.getByRole('button', { name: 'Save preferences' }))
    expect(container.querySelector('p.note')).toBeNull()
  })
})
