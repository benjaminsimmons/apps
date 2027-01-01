// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { scaleAmount } from '../src/menu/addAmounts.ts'
import { MealEditor } from '../src/menu/MealEditor.tsx'
import { MealPeople } from '../src/menu/MealPeople.tsx'
import { NO_MEAL } from '../src/menu/meals.ts'
import { PEOPLE, cookingIngredients, setPeople } from '../src/menu/people.ts'
import { shoppingList } from '../src/menu/shopping.ts'
import { exportJson, parseJson } from '../src/menu/transfer.ts'
import { emptyMenu } from '../src/menu/types.ts'
import { NOW, ing, sampleMeal, sampleWeek } from './menu-fixtures.ts'

afterEach(cleanup)
const curry = sampleMeal('curry', 'Curry', [ing('a', 'Chicken', '500 g', 'ALDI', 'meat'), ing('b', 'Coriander', 'a handful', 'ALDI', 'veg')], { serves: 4 })
const data = { ...emptyMenu(), meals: [curry], weeks: [sampleWeek({ mealIds: ['curry'] })] }

describe('amounts for more or fewer people', () => {
  it('scales what it can read, and leaves the rest as typed', () => {
    const cases: [string, number, string][] = [['500 g', 1.5, '750 g'], ['500 g', 2 / 3, '333 g'], ['1 tin', 1.5, '1 1/2 tins'], ['2 tins', 0.5, '1 tin'], ['1/2 cup', 2, '1 cup'],
      ['3', 2, '6'], ['5 g', 0.5, '2.5 g'], ['a handful', 2, 'a handful'], ['2 x 400 g tins', 2, '4 x 400 g tins'], ['1 x 400g', 1.5, '1 1/2 x 400g'], ['2-3 cloves', 2, '4-6 cloves'], ['1½ to 2 cups', 2, '3 to 4 cups'], ['2 large', 2, '4 large'], ['1 heaped tsp', 2, '2 heaped tsp'], ['1 cup (250 ml)', 2, '2 cups'], ['size 7', 2, 'size 7'], ['1 of 2 halves', 2, '1 of 2 halves'], ['', 2, ''], ['2 Tins', 1, '2 Tins']]
    for (const [typed, by, want] of cases) expect(scaleAmount(typed, by)).toBe(want)
  })
  it('saves both numbers, leaving out a "cook for" that changes nothing', () => {
    const saved = (serves: number | null, cookFor: number | null) => {
      const { serves: s, cookFor: c } = setPeople(data, 'curry', { serves, cookFor }, NOW).meals[0]
      return [s, c]
    }
    expect(saved(4, 6)).toEqual([4, 6])
    expect(saved(4, 4)).toEqual([4, undefined])
    expect(saved(null, 6)).toEqual([undefined, undefined])
    expect(setPeople(data, 'curry', { serves: 4, cookFor: null }, NOW).meals[0]).not.toHaveProperty('cookFor')
    for (const bad of [0, 2.5, 100, NaN]) expect(() => setPeople(data, 'curry', { serves: 4, cookFor: bad }, NOW)).toThrow(PEOPLE)
    expect(() => setPeople(data, 'gone', { serves: 4, cookFor: 6 }, NOW)).toThrow(NO_MEAL)
  })
  it('changes the shopping list, and keeps what was typed', () => {
    const six = setPeople(data, 'curry', { serves: 4, cookFor: 6 }, NOW)
    expect(shoppingList(six)[0].aisles.flatMap((a) => a.items.map((i) => i.amounts))).toEqual([['a handful'], ['750 g']])
    expect(six.meals[0].ingredients).toEqual(curry.ingredients)
    expect(cookingIngredients(curry)).toBe(curry.ingredients)
    expect(parseJson(exportJson(six)).meals[0].cookFor).toBe(6)
    expect(() => parseJson(exportJson({ ...six, meals: [{ ...curry, cookFor: 0 }] }))).toThrow()
  })
  it('shows the changed amount on the meal, and the typed one when changing it', () => {
    render(<MealEditor meal={{ ...curry, cookFor: 6 }} shops={[]} onAdd={vi.fn()} onUpdate={vi.fn()} onDelete={vi.fn()} />)
    expect(screen.getByText('750 g · ALDI · Meat')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Change Chicken' }))
    expect(screen.getByDisplayValue('500 g')).toBeTruthy()
  })
  it('asks how many to cook for once it knows how many the amounts are for', () => {
    const onSave = vi.fn(() => true)
    const { rerender } = render(<MealPeople serves={undefined} cookFor={undefined} onSave={onSave} />)
    expect(screen.queryByLabelText('Cook for (people)')).toBeNull()
    fireEvent.change(screen.getByLabelText('The amounts are for (people)'), { target: { value: '4' } })
    expect(onSave).not.toHaveBeenCalled()
    fireEvent.blur(screen.getByLabelText('The amounts are for (people)'))
    expect(onSave).toHaveBeenLastCalledWith({ serves: 4, cookFor: null })
    rerender(<MealPeople serves={4} cookFor={undefined} onSave={onSave} />)
    fireEvent.change(screen.getByLabelText('Cook for (people)'), { target: { value: '6' } })
    fireEvent.keyDown(screen.getByLabelText('Cook for (people)'), { key: 'Enter' })
    fireEvent.blur(screen.getByLabelText('Cook for (people)'))
    expect(onSave).toHaveBeenCalledTimes(2)
    expect(onSave).toHaveBeenLastCalledWith({ serves: 4, cookFor: 6 })
    rerender(<MealPeople serves={4} cookFor={6} onSave={onSave} />)
    expect(screen.getByRole('status').textContent).toContain('changed from 4 to 6')
    rerender(<MealPeople serves={5} cookFor={6} onSave={onSave} />)
    expect(screen.getByLabelText('The amounts are for (people)')).toHaveProperty('value', '5')
  })
})
