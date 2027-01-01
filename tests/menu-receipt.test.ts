import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { MenuError, type MenuData } from '../src/menu/types.ts'
import { currentWeek } from '../src/menu/currentWeek.ts'
import { shoppingList } from '../src/menu/shopping.ts'
import { shopNames } from '../src/menu/shops.ts'
import { RECEIPT_EMPTY, RECEIPT_NOTHING, SAVE_NOTHING, readReceipt, receiptRows, saveReceipt, toBuy, type ReceiptRow } from '../src/menu/receipt.ts'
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
  return () => 'r' + ++n
}

/** A made-up receipt. */
const RECEIPT = [
  'ALDI STORES',
  'ABN 12 345 678 901',
  'BEEF MINCE 500G        $7.99',
  '2 x Spaghetti 500g      3.00',
  '9310000123456 Broccoli  2.49',
  'Milk 2L                 3.10',
  'Milk 2L                 3.10',
  'SUBTOTAL               19.68',
  'TOTAL                  19.68',
  'EFTPOS                 19.68',
  'Thank you for shopping',
  '----------------------------',
].join('\n')

describe('menu receipt', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/menu/receipt.ts', import.meta.url)), 'utf8')
    const imports = source.split('\n').filter((l) => l.startsWith('import ') && !l.startsWith('import type '))
    expect(imports).toEqual([
      "import { live } from '../shared/records.ts'",
      "import { MenuError } from './types.ts'",
      "import { matchItem } from './match.ts'",
      "import { usualRange } from './shopDays.ts'",
      "import { shoppingList } from './shopping.ts'",
      "import { toggleHave } from './tickOff.ts'",
      "import { addExtra } from './extras.ts'",
      "import { noteShop } from './shops.ts'",
    ])
  })
  it('read', () => {
    expect(readReceipt(RECEIPT, ['Coles', 'ALDI'])).toEqual({ shop: 'ALDI', items: ['Beef mince 500g', 'Spaghetti 500g', 'Broccoli', 'Milk 2L'] })
  })
  it('read-no-shop', () => {
    expect(readReceipt('Bananas 1.20\nBread $4.00', ['Coles']).shop).toBe('')
    expect(readReceipt('Bananas 1.20', []).items).toEqual(['Bananas'])
  })
  it('read-shop-whole-word', () => {
    expect(readReceipt('COLESLAW 3.50', ['Coles']).shop).toBe('')
  })
  it('read-quantities', () => {
    expect(readReceipt('3 @ 1.50 Avocados 4.50\n2x Lemons 1.00\nOnions 1.2kg @ 2.50/kg 3.00', []).items).toEqual(['Avocados', 'Lemons', 'Onions 1.2kg'])
  })
  it('read-refused', () => {
    fails(() => readReceipt('  ', []), RECEIPT_EMPTY)
    fails(() => readReceipt('TOTAL 4.00\n4.00\n--', []), RECEIPT_NOTHING)
  })
  it('to-buy', () => {
    const listed = shoppingList(sampleData()).flatMap((g) => g.aisles.flatMap((x) => x.items))
    expect(toBuy(sampleData())).toEqual(listed.map((i) => ({ key: i.key, name: i.name })))
    const item = toBuy(sampleData()).find((t) => t.name === 'Beef mince')
    expect(item?.key).toBe('beef mince')
    expect(toBuy({ version: 1, meals: [], weeks: [] })).toEqual([])
  })
  it('rows', () => {
    const rows = receiptRows(['Beef mince 500G', 'Broccoli', 'Milk 2L'], sampleData())
    expect(rows).toEqual([
      { name: 'Beef mince 500G', use: { kind: 'have', key: 'beef mince' } },
      { name: 'Broccoli', use: { kind: 'have', key: 'broccoli' } },
      { name: 'Milk 2L', use: { kind: 'extra', aisle: 'other' } },
    ])
  })
  it('rows-no-week', () => {
    const data: MenuData = { ...sampleData(), weeks: [] }
    expect(receiptRows(['Broccoli'], data)).toEqual([{ name: 'Broccoli', use: { kind: 'extra', aisle: 'other' } }])
  })
  it('save', () => {
    const data = sampleData()
    const rows: ReceiptRow[] = [
      { name: 'Beef mince 500G', use: { kind: 'have', key: 'beef mince' } },
      { name: 'Broccoli', use: { kind: 'have', key: 'broccoli' } },
      { name: ' Milk ', use: { kind: 'extra', aisle: 'dairy' } },
      { name: 'Gum', use: { kind: 'skip' } },
    ]
    const saved = saveReceipt(data, rows, 'IGA', NOW, ids())
    expect(saved.ticked).toBe(2)
    expect(saved.added).toBe(1)
    const week = currentWeek(saved.data)
    expect(week?.have).toEqual(['beef mince', 'broccoli'])
    expect(week?.updatedAt).toBe(NOW.toISOString())
    expect(saved.data.extras).toEqual([{ id: 'r1', updatedAt: NOW.toISOString(), name: 'Milk', shop: 'IGA', aisle: 'dairy' }])
    expect(shopNames(saved.data)).toContain('IGA')
    expect(currentWeek(data)?.have).toBeUndefined()
  })
  it('save-already', () => {
    const data = sampleData()
    data.weeks[0] = { ...data.weeks[0], have: ['broccoli'] }
    data.extras = [{ id: 'e1', updatedAt: STAMP, name: 'Milk', shop: '', aisle: 'dairy' }]
    const saved = saveReceipt(data, [
      { name: 'Broccoli', use: { kind: 'have', key: 'broccoli' } },
      { name: 'milk', use: { kind: 'extra', aisle: 'dairy' } },
    ], '', NOW, ids())
    expect(saved.ticked).toBe(0)
    expect(saved.added).toBe(0)
    expect(saved.data.extras).toEqual(data.extras)
    expect(currentWeek(saved.data)?.updatedAt).toBe(STAMP)
  })
  it('save-refused', () => {
    fails(() => saveReceipt(sampleData(), [{ name: 'Gum', use: { kind: 'skip' } }], '', NOW, ids()), SAVE_NOTHING)
    fails(() => saveReceipt(sampleData(), [{ name: '  ', use: { kind: 'extra', aisle: 'other' } }], '', NOW, ids()), SAVE_NOTHING)
  })
})
