// @vitest-environment jsdom
// The screens for planning several weeks ahead.
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FirstDay } from '../src/menu/FirstDay.tsx'
import { NextPlan } from '../src/menu/NextPlan.tsx'
import { PlanPicker } from '../src/menu/PlanPicker.tsx'
import { PlanSettings } from '../src/menu/PlanSettings.tsx'
import { planChoice } from '../src/menu/planSettings.ts'
import type { ChosenDays } from '../src/menu/shopDays.ts'
import { ShoppingPage } from '../src/menu/ShoppingPage.tsx'
import { menuActions } from '../src/menu/actions.ts'
import { sampleData } from './menu-fixtures.ts'

afterEach(() => { vi.restoreAllMocks() })
const button = (name: string | RegExp) => screen.getByRole('button', { name })

it('the row of weeks says which is chosen, and is left out for one week', async () => {
  const rows = [{ name: 'This week', days: '4 to 10 Jan', picked: '4 of 7' }, { name: 'Next week', days: '11 to 17 Jan', picked: 'Empty' }]
  const onChoose = vi.fn()
  const { container, rerender } = render(<PlanPicker rows={rows} ahead={0} onChoose={onChoose} />)
  expect(button(/^This week/).getAttribute('aria-pressed')).toBe('true')
  await userEvent.click(button(/^Next week/))
  expect(onChoose).toHaveBeenCalledWith(1)
  rerender(<PlanPicker rows={rows.slice(0, 1)} ahead={0} onChoose={onChoose} />)
  expect(container.innerHTML).toBe('')
})

describe('starting the next week', () => {
  it('asks first while this one has not ended', async () => {
    const onBegin = vi.fn(() => true)
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<NextPlan data={sampleData()} today="2027-01-06" onBegin={onBegin} />)
    await userEvent.click(screen.getByText('Start next week early'))
    await userEvent.click(button('Start next week'))
    expect(onBegin).not.toHaveBeenCalled()
    ask.mockReturnValue(true)
    await userEvent.click(button('Start next week'))
    expect(onBegin).toHaveBeenCalledWith('2027-01-11', true)
  })
  it('says when this one ended, and takes another first day', async () => {
    const onBegin = vi.fn(() => true)
    render(<NextPlan data={sampleData()} today="2027-01-12" onBegin={onBegin} />)
    expect(screen.getByText('This week ended on Sun 10 Jan.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2027-01-12' } })
    await userEvent.click(button('Start next week'))
    expect(onBegin).toHaveBeenCalledWith('2027-01-12', true)
  })
  it('the first day can be changed', async () => {
    const onSave = vi.fn(() => true)
    render(<FirstDay name="this week" start="2027-01-04" onSave={onSave} />)
    fireEvent.change(screen.getByLabelText('First day of this week'), { target: { value: '2027-01-05' } })
    await userEvent.click(button('Save'))
    expect(onSave).toHaveBeenCalledWith('2027-01-05')
  })
})

describe('the settings', () => {
  it('ask when a change applies only if it changes this week, and name what comes off', async () => {
    const onSave = vi.fn(() => true)
    render(<PlanSettings data={sampleData()} onSave={onSave} />)
    await userEvent.click(button('More: Plans ahead'))
    expect(screen.queryByRole('radio')).toBeNull()
    for (let i = 0; i < 4; i++) await userEvent.click(button('Fewer: Dinner meals in each plan'))
    expect(screen.queryByRole('alert')).toBeNull()
    await userEvent.click(screen.getByLabelText('Now, in this week too'))
    expect(screen.getByRole('alert').textContent).toContain('This week: Fish and chips')
    await userEvent.click(button('Save and take them off'))
    expect(onSave).toHaveBeenCalledWith({ ...planChoice(sampleData()), ahead: 4, counts: { breakfast: 7, lunch: 7, dinner: 3 } }, 'now')
    expect(screen.getByRole('status').textContent).toBe('Saved.')
  })
  it('Cancel puts the numbers back, and the last meal of the day stays ticked', async () => {
    render(<PlanSettings data={sampleData()} onSave={vi.fn(() => true)} />)
    expect((screen.getByLabelText('Dinner') as HTMLInputElement).disabled).toBe(true)
    await userEvent.click(button('Fewer: Days in each plan'))
    expect(screen.getByRole('group', { name: 'Dinner meals in each plan' }).textContent).toBe('−6+')
    await userEvent.click(button('Cancel'))
    expect(screen.getByRole('group', { name: 'Days in each plan' }).textContent).toBe('−7+')
  })
})

it('the shopping list takes other days for this shop, and ticks for those days', async () => {
  const actions = menuActions(() => true, () => 'id')
  const toggleHave = vi.spyOn(actions, 'toggleHave')
  const Page = () => {
    const [chosen, setChosen] = useState<ChosenDays | null>(null)
    return <ShoppingPage data={sampleData()} actions={actions} chosen={chosen} onChoose={setChosen} />
  }
  render(<Page />)
  expect(screen.getByText('Everything for 4 to 10 Jan: 4 dinners.')).toBeTruthy()
  await userEvent.click(screen.getByText('Everything for 4 to 10 Jan: 4 dinners.'))
  for (let i = 0; i < 6; i++) await userEvent.click(button('Fewer: Days to shop for'))
  expect(screen.getByText('Everything for 4 Jan: 1 dinner.')).toBeTruthy()
  await userEvent.click(screen.getByRole('checkbox', { name: 'Have Beef mince' }))
  expect(toggleHave).toHaveBeenCalledWith('beef mince', true, { from: '2027-01-04', to: '2027-01-04' })
  fireEvent.change(screen.getByLabelText('From'), { target: { value: '2027-02-01' } })
  expect(screen.getByText('Nothing to buy yet.', { exact: false })).toBeTruthy()
  await userEvent.click(button('Back to the usual days'))
  expect(screen.getByText('Everything for 4 to 10 Jan: 4 dinners.')).toBeTruthy()
})
