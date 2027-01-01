// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { FreezerItemPage } from '../src/menu/FreezerItemPage.tsx'
import { NEW_ITEM, addFreezer, takeOne, madeBatch, updateFreezer, findFreezer } from '../src/menu/freezer.ts'
import type { FreezerActions } from '../src/menu/freezerActions.ts'
import { emptyMenu, type MenuData } from '../src/menu/types.ts'
import { NOW } from './menu-fixtures.ts'

const TODAY = NOW.toISOString().slice(0, 10)
const page = (data: MenuData) => (
  <FreezerItemPage data={data} item={findFreezer(data, 'm')} today={TODAY} actions={{} as FreezerActions} geminiKey="" fetchFn={vi.fn()} onDeleted={vi.fn()} />
)

it('a name being typed survives a portion taken out, and a new batch size is offered', async () => {
  const data = madeBatch(addFreezer(emptyMenu(), { ...NEW_ITEM, name: 'Muffins' }, NOW, 'm'), 'm', 12, TODAY, NOW)
  const { rerender } = render(page(data))
  await userEvent.type(screen.getByLabelText('Name'), ' with nuts')
  const later = new Date(NOW.getTime() + 1000)
  const taken = takeOne(data, 'm', later)
  rerender(page(taken))
  expect(screen.getByText(/^11 portions left\./)).toBeTruthy()
  expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Muffins with nuts')
  rerender(page(updateFreezer(taken, 'm', { ...NEW_ITEM, name: 'Muffins', makes: 24 }, later)))
  expect((screen.getByLabelText('Portions put in the freezer') as HTMLInputElement).value).toBe('24')
})
