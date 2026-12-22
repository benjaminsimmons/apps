import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { MenuError, type MenuData, type Shop } from '../src/menu/types.ts'
import {
  NO_SHOP, SHOP_NAME, SHOP_TAKEN,
  addShop, deleteShop, moveShop, noteShop, renameShop, shopNames, usedShops,
} from '../src/menu/shops.ts'
import { NOW, STAMP, sampleData } from './menu-fixtures.ts'

const fails = (f: () => unknown, message: string): void => {
  try { f() } catch (e) {
    expect(e instanceof MenuError).toBe(true)
    expect((e as Error).message).toBe(message)
    return
  }
  throw new Error('expected a MenuError: ' + message)
}
const ids = () => {
  let n = 0
  return () => 'shop' + ++n
}
const shop = (id: string, name: string, order: number, over: Partial<Shop> = {}): Shop => ({ id, name, order, updatedAt: STAMP, ...over })
const withList = (): MenuData => ({ ...sampleData(), shops: [shop('a', 'ALDI', 0), shop('c', 'Coles', 1), shop('w', 'Woolworths', 2)] })
const at = NOW.toISOString()

describe('menu shops', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/menu/shops.ts', import.meta.url)), 'utf8')
    const imports = source.split('\n').filter((l) => l.startsWith('import ') && !l.startsWith('import type '))
    expect(imports).toEqual([
      "import { live, touch } from '../shared/records.ts'",
      "import { MenuError } from './types.ts'",
    ])
  })
  it('used', () => {
    const data = sampleData()
    data.meals[0].ingredients[0].shop = 'aldi'
    data.extras = [{ id: 'x', name: 'Milk', shop: 'IGA', aisle: 'dairy', updatedAt: STAMP }, { id: 'y', name: 'Gone', shop: 'Gone shop', aisle: 'other', updatedAt: STAMP, deleted: true }]
    expect(usedShops(data)).toEqual(['aldi', 'Coles', 'IGA'])
  })
  it('names-before-any-saved', () => {
    expect(shopNames(sampleData())).toEqual(['ALDI', 'Coles'])
  })
  it('names-saved', () => {
    const data = withList()
    data.shops = [shop('w', 'Woolworths', 0), shop('a', 'ALDI', 1), shop('g', 'Gone', 2, { deleted: true })]
    expect(shopNames(data), 'a shop in use but not on the list comes after it').toEqual(['Woolworths', 'ALDI', 'Coles'])
    data.meals[0].ingredients[0].shop = 'gone'
    expect(shopNames(data), 'a removed shop stays off the list').toEqual(['Woolworths', 'ALDI', 'Coles'])
  })
  it('add', () => {
    const before = sampleData()
    const after = addShop(before, '  IGA ', NOW, ids())
    expect(after.shops).toEqual([
      { id: 'shop1', name: 'ALDI', order: 0, updatedAt: at },
      { id: 'shop2', name: 'Coles', order: 1, updatedAt: at },
      { id: 'shop3', name: 'IGA', order: 2, updatedAt: at },
    ])
    expect(before.shops).toBeUndefined()
    expect(shopNames(after)).toEqual(['ALDI', 'Coles', 'IGA'])
  })
  it('add-refused', () => {
    fails(() => addShop(withList(), '  ', NOW, ids()), SHOP_NAME)
    fails(() => addShop(withList(), 'coles', NOW, ids()), SHOP_TAKEN)
  })
  it('add-revives', () => {
    const data = withList()
    data.shops = [shop('a', 'ALDI', 0), shop('g', 'IGA', 1, { deleted: true }), shop('c', 'Coles', 2)]
    const after = addShop(data, 'iga', NOW, ids())
    expect(after.shops?.find((s) => s.id === 'g')).toEqual({ id: 'g', name: 'iga', order: 3, updatedAt: at, deleted: false })
    expect(after.shops).toHaveLength(3)
  })
  it('note', () => {
    const data = withList()
    expect(noteShop(data, '', NOW, ids())).toBe(data)
    expect(noteShop(data, 'coles ', NOW, ids())).toBe(data)
    const plain = sampleData()
    expect(noteShop(plain, 'ALDI', NOW, ids())).toBe(plain)
    expect(shopNames(noteShop(data, 'IGA', NOW, ids()))).toEqual(['ALDI', 'Coles', 'Woolworths', 'IGA'])
  })
  it('note-revives', () => {
    const removed = deleteShop(withList(), 'ALDI', NOW, ids())
    expect(shopNames(removed)).toEqual(['Coles', 'Woolworths'])
    expect(shopNames(noteShop(removed, 'aldi', NOW, ids()))).toEqual(['Coles', 'Woolworths', 'aldi'])
  })
  it('move-adds-used', () => {
    const data: MenuData = { ...sampleData(), shops: [shop('w', 'Woolworths', 0)] }
    const after = moveShop(data, 'Coles', -1, NOW, ids())
    expect(shopNames(after)).toEqual(['Woolworths', 'Coles', 'ALDI'])
    expect(after.shops?.map((s) => s.name)).toEqual(['Woolworths', 'ALDI', 'Coles'])
  })
  it('note-already-used', () => {
    const data = sampleData()
    data.meals[0].ingredients[0].shop = 'IGA'
    const after = noteShop(data, 'IGA', NOW, ids())
    expect(after).toBe(data)
  })
  it('rename', () => {
    const data = withList()
    const after = renameShop(data, 'ALDI', ' Aldi Stores ', NOW, ids())
    expect(after.shops?.find((s) => s.id === 'a')).toEqual({ id: 'a', name: 'Aldi Stores', order: 0, updatedAt: at })
    const spag = after.meals.find((m) => m.id === 'spag')
    expect(spag?.ingredients.map((i) => i.shop)).toEqual(['Aldi Stores', 'Aldi Stores', 'Aldi Stores'])
    expect(spag?.updatedAt).toBe(at)
    expect(after.meals.find((m) => m.id === 'fish')?.updatedAt).toBe(STAMP)
    expect(data.meals.find((m) => m.id === 'spag')?.ingredients[0].shop).toBe('ALDI')
  })
  it('rename-extras', () => {
    const data = withList()
    data.extras = [{ id: 'x', name: 'Milk', shop: 'aldi', aisle: 'dairy', updatedAt: STAMP }, { id: 'y', name: 'Bread', shop: 'Coles', aisle: 'bakery', updatedAt: STAMP }]
    const after = renameShop(data, 'ALDI', 'Aldi', NOW, ids())
    expect(after.extras).toEqual([{ id: 'x', name: 'Milk', shop: 'Aldi', aisle: 'dairy', updatedAt: at }, data.extras[1]])
  })
  it('rename-before-any-saved', () => {
    const after = renameShop(sampleData(), 'Coles', 'Coles Local', NOW, ids())
    expect(shopNames(after)).toEqual(['ALDI', 'Coles Local'])
    expect(after.meals.find((m) => m.id === 'fish')?.ingredients.map((i) => i.shop)).toEqual(['Coles Local', 'Coles Local'])
  })
  it('rename-refused', () => {
    fails(() => renameShop(withList(), 'IGA', 'Other', NOW, ids()), NO_SHOP)
    fails(() => renameShop(withList(), 'ALDI', ' ', NOW, ids()), SHOP_NAME)
    fails(() => renameShop(withList(), 'ALDI', 'coles', NOW, ids()), SHOP_TAKEN)
  })
  it('rename-case', () => {
    expect(shopNames(renameShop(withList(), 'ALDI', 'Aldi', NOW, ids()))).toEqual(['Aldi', 'Coles', 'Woolworths'])
  })
  it('move', () => {
    const data = withList()
    const down = moveShop(data, 'ALDI', 1, NOW, ids())
    expect(shopNames(down)).toEqual(['Coles', 'ALDI', 'Woolworths'])
    expect(down.shops?.find((s) => s.id === 'w')?.updatedAt).toBe(STAMP)
    expect(down.shops?.find((s) => s.id === 'a')?.updatedAt).toBe(at)
    expect(shopNames(moveShop(data, 'Woolworths', -1, NOW, ids()))).toEqual(['ALDI', 'Woolworths', 'Coles'])
    expect(moveShop(data, 'ALDI', -1, NOW, ids())).toBe(data)
    expect(moveShop(data, 'Woolworths', 1, NOW, ids())).toBe(data)
    fails(() => moveShop(data, 'IGA', 1, NOW, ids()), NO_SHOP)
  })
  it('move-before-any-saved', () => {
    expect(shopNames(moveShop(sampleData(), 'Coles', -1, NOW, ids()))).toEqual(['Coles', 'ALDI'])
  })
  it('delete', () => {
    const data = withList()
    const after = deleteShop(data, 'coles', NOW, ids())
    expect(after.shops?.find((s) => s.id === 'c')).toEqual({ id: 'c', name: 'Coles', order: 1, updatedAt: at, deleted: true })
    expect(shopNames(after)).toEqual(['ALDI', 'Woolworths'])
    expect(after.meals).toBe(data.meals)
    fails(() => deleteShop(after, 'Coles', NOW, ids()), NO_SHOP)
  })
  it('delete-before-any-saved', () => {
    expect(shopNames(deleteShop(sampleData(), 'ALDI', NOW, ids()))).toEqual(['Coles'])
  })
})
