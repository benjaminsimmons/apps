// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MealNutrition } from '../src/menu/MealNutrition.tsx'
import { MealPage } from '../src/menu/MealPage.tsx'
import { NUTRITION_NOTHING } from '../src/menu/nutrition.ts'
import type { MenuData, Nutrition } from '../src/menu/types.ts'
import { geminiReply } from './gemini-reply.ts'
import { sampleData } from './menu-fixtures.ts'
import { usePageData } from './menu-page-data.ts'

afterEach(cleanup)

const FULL = { calories: 520, protein: 31, carbs: 60, fibre: 8 }
const LABELS = ['Calories (kcal)', 'Protein (g)', 'Carbs (g)', 'Fibre (g)']
const box = (label: string) => screen.getByLabelText<HTMLInputElement>(label)
const values = () => LABELS.map((label) => box(label).value)
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const press = (name: string) => userEvent.click(button(name))
const saver = (ok = true) => vi.fn<(nutrition: Nutrition) => boolean>(() => ok)

describe('MealNutrition', () => {
  it('first use: says there is none, and saves only what is typed', async () => {
    const onSave = saver()
    render(<MealNutrition nutrition={undefined} onSave={onSave} estimate={null} />)
    expect(screen.getByRole('heading', { name: 'Nutrition' })).toBeTruthy()
    expect(screen.getByText('No nutrition yet.')).toBeTruthy()
    await press('Add nutrition')
    expect(values()).toEqual(['', '', '', ''])
    expect(screen.queryByRole('button', { name: 'Estimate with Gemini' })).toBeNull()
    await userEvent.type(box('Protein (g)'), '31.5')
    await userEvent.type(box('Fibre (g)'), '0')
    await press('Save nutrition')
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave).toHaveBeenCalledWith({ protein: 31.5, fibre: 0 })
    expect(screen.queryByRole('button', { name: 'Save nutrition' })).toBeNull()
  })

  it('shows what is saved, 0 included, and leaves out what is not', () => {
    const { rerender } = render(<MealNutrition nutrition={FULL} onSave={saver()} estimate={null} />)
    for (const line of ['Calories: 520 kcal', 'Protein: 31 g', 'Carbs: 60 g', 'Fibre: 8 g']) expect(screen.getByText(line)).toBeTruthy()
    rerender(<MealNutrition nutrition={{ fibre: 0 }} onSave={saver()} estimate={null} />)
    expect(screen.getByText('Fibre: 0 g')).toBeTruthy()
    expect(screen.queryByText(/^Protein:/)).toBeNull()
  })

  it('opens with the saved numbers, and clearing them all saves none', async () => {
    const onSave = saver()
    render(<MealNutrition nutrition={FULL} onSave={onSave} estimate={null} />)
    await press('Change nutrition')
    expect(values()).toEqual(['520', '31', '60', '8'])
    for (const label of LABELS) await userEvent.clear(box(label))
    await press('Save nutrition')
    expect(onSave).toHaveBeenCalledWith({})
  })

  it('stays open with what was typed when the save is refused', async () => {
    const onSave = saver(false)
    render(<MealNutrition nutrition={undefined} onSave={onSave} estimate={null} />)
    await press('Add nutrition')
    await userEvent.type(box('Carbs (g)'), 'lots')
    await press('Save nutrition')
    expect(onSave).toHaveBeenCalledWith({ carbs: NaN })
    expect(box('Carbs (g)').value).toBe('lots')
  })

  it('cancel saves nothing, and opening again starts from what is saved', async () => {
    const onSave = saver()
    render(<MealNutrition nutrition={FULL} onSave={onSave} estimate={null} />)
    await press('Change nutrition')
    await userEvent.type(box('Carbs (g)'), '5')
    await press('Cancel')
    expect(onSave).not.toHaveBeenCalled()
    await press('Change nutrition')
    expect(values()).toEqual(['520', '31', '60', '8'])
  })

  it('an estimate fills only the boxes it has numbers for, and waits to be saved', async () => {
    const onSave = saver()
    render(<MealNutrition nutrition={{ fibre: 8 }} onSave={onSave} estimate={() => Promise.resolve({ calories: 400, protein: 20 })} />)
    await press('Change nutrition')
    await press('Estimate with Gemini')
    await screen.findByDisplayValue('400')
    expect(values()).toEqual(['400', '20', '', '8'])
    expect(onSave).not.toHaveBeenCalled()
    await press('Save nutrition')
    expect(onSave).toHaveBeenCalledWith({ calories: 400, protein: 20, fibre: 8 })
  })

  it('locks the form while estimating, and ignores an answer that comes after Cancel', async () => {
    let answer: (nutrition: Nutrition) => void = () => undefined
    const estimate = () => new Promise<Nutrition>((resolve) => { answer = resolve })
    const onSave = saver()
    render(<MealNutrition nutrition={{ fibre: 8 }} onSave={onSave} estimate={estimate} />)
    await press('Change nutrition')
    await press('Estimate with Gemini')
    expect(button('Estimating…').disabled).toBe(true)
    expect(button('Save nutrition').disabled).toBe(true)
    for (const label of LABELS) expect(box(label).matches(':disabled')).toBe(true)
    await press('Cancel')
    await press('Change nutrition')
    await act(async () => {
      answer(FULL)
      await Promise.resolve()
    })
    expect(values()).toEqual(['', '', '', '8'])
    expect(button('Estimate with Gemini').disabled).toBe(false)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('ignores a late answer while the reopened form is estimating again', async () => {
    const answers: ((nutrition: Nutrition) => void)[] = []
    const estimate = () => new Promise<Nutrition>((resolve) => { answers.push(resolve) })
    render(<MealNutrition nutrition={undefined} onSave={saver()} estimate={estimate} />)
    await press('Add nutrition')
    await press('Estimate with Gemini')
    await press('Cancel')
    await press('Add nutrition')
    await press('Estimate with Gemini')
    await act(async () => {
      answers[0](FULL)
      await Promise.resolve()
    })
    expect(values()).toEqual(['', '', '', ''])
    expect(button('Estimating…').disabled).toBe(true)
    await act(async () => {
      answers[1]({ calories: 300 })
      await Promise.resolve()
    })
    expect(values()).toEqual(['300', '', '', ''])
    expect(button('Save nutrition').disabled).toBe(false)
  })

  it('says why an estimate failed, and leaves the boxes alone', async () => {
    render(<MealNutrition nutrition={FULL} onSave={saver()} estimate={() => Promise.reject(new Error('Gemini is busy.'))} />)
    await press('Change nutrition')
    await press('Estimate with Gemini')
    expect((await screen.findByRole('alert')).textContent).toBe('Gemini is busy.')
    expect(values()).toEqual(['520', '31', '60', '8'])
    expect(button('Save nutrition').disabled).toBe(false)
  })
})

describe('nutrition on the meal page', () => {
  const from = sampleData()
  function Page({ geminiKey, reply, asked, onData }: { geminiKey: string; reply: string; asked?: string[]; onData?: (d: MenuData) => void }) {
    const { data, actions } = usePageData(from, onData)
    return <MealPage data={data} meal={data.meals.find((m) => m.id === 'pizza') ?? null} actions={actions} geminiKey={geminiKey}
      fetchFn={geminiReply(reply, asked)} onDeleted={() => undefined} onCopied={() => undefined} />
  }

  it('saves and shows typed numbers with no Gemini key', async () => {
    const onData = vi.fn<(d: MenuData) => void>()
    render(<Page geminiKey="" reply="" onData={onData} />)
    await press('Add nutrition')
    expect(screen.queryByRole('button', { name: 'Estimate with Gemini' })).toBeNull()
    await userEvent.type(box('Calories (kcal)'), '700')
    await press('Save nutrition')
    expect(onData.mock.lastCall?.[0].meals.find((m) => m.id === 'pizza')?.nutrition).toEqual({ calories: 700 })
    expect(screen.getByText('Calories: 700 kcal')).toBeTruthy()
  })

  it('asks Gemini about this meal, and saves only on "Save nutrition"', async () => {
    const asked: string[] = []
    const onData = vi.fn<(d: MenuData) => void>()
    render(<Page geminiKey="k" reply={JSON.stringify(FULL)} asked={asked} onData={onData} />)
    await press('Add nutrition')
    expect(asked).toEqual([])
    await press('Estimate with Gemini')
    await screen.findByDisplayValue('520')
    expect(asked).toHaveLength(1)
    expect(asked[0]).toContain('Homemade pizza')
    expect(onData).not.toHaveBeenCalled()
    await press('Save nutrition')
    expect(onData.mock.lastCall?.[0].meals.find((m) => m.id === 'pizza')?.nutrition).toEqual(FULL)
  })

  it('says so when the answer has no numbers', async () => {
    render(<Page geminiKey="k" reply="I cannot say." />)
    await press('Add nutrition')
    await press('Estimate with Gemini')
    expect((await screen.findByRole('alert')).textContent).toBe(NUTRITION_NOTHING)
    expect(values()).toEqual(['', '', '', ''])
  })
})
