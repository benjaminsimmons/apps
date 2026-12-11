import { describe, expect, it } from 'vitest'
import { LEAD_WORDS, MONTHS, TRAIL_WORDS, WEEKDAYS, parseSpokenDates, readDate, tokens, trimFillers } from '../src/menu/phrase.ts'

// 28 December 2026 is a Monday.
const TODAY = '2026-12-28'
const read = (text: string, today = TODAY) => readDate(tokens(text), 0, today)

describe('menu phrase', () => {
  it('tokens', () => {
    expect(tokens('Mince, chicken. 2/1')).toEqual(['mince', ',', 'chicken', ',', '2/1'])
    expect(tokens('  Ham;  eggs!  Milk?  ')).toEqual(['ham', ',', 'eggs', ',', 'milk', ','])
    expect(tokens('')).toEqual([])
  })
  it('fillers', () => {
    expect(LEAD_WORDS).toEqual(['and', 'then', 'also', 'the', 'my'])
    expect(TRAIL_WORDS).toContain('bb')
    const words = ['and', 'the', 'chicken', 'use', 'by']
    expect(trimFillers(words)).toEqual(['chicken'])
    expect(words).toHaveLength(5)
    expect(trimFillers(['leg', 'of', 'lamb', 'best', 'before'])).toEqual(['leg', 'of', 'lamb'])
    expect(trimFillers(['the', 'by'])).toEqual([])
  })
  it('relative', () => {
    expect(WEEKDAYS[5]).toBe('friday')
    expect(read('today')).toEqual({ date: '2026-12-28', length: 1 })
    expect(read('tomorrow')).toEqual({ date: '2026-12-29', length: 1 })
    expect(read('friday')).toEqual({ date: '2027-01-01', length: 1 })
    expect(read('monday')).toEqual({ date: '2026-12-28', length: 1 })
    expect(read('sunday')).toEqual({ date: '2027-01-03', length: 1 })
  })
  it('slash', () => {
    expect(read('2/1')).toEqual({ date: '2027-01-02', length: 1 })
    expect(read('30/12')).toEqual({ date: '2026-12-30', length: 1 })
    expect(read('2/1/27')).toEqual({ date: '2027-01-02', length: 1 })
    expect(read('02/01/2028')).toEqual({ date: '2028-01-02', length: 1 })
    expect(read('12/13')).toBeNull()
    expect(read('1/2/3')).toBeNull()
  })
  it('day-month', () => {
    expect(read('1st jan')).toEqual({ date: '2027-01-01', length: 2 })
    expect(read('1 january')).toEqual({ date: '2027-01-01', length: 2 })
    expect(read('1st of january 2027')).toEqual({ date: '2027-01-01', length: 4 })
    expect(read('3rd jan 2028')).toEqual({ date: '2028-01-03', length: 3 })
    expect(read('22nd sept')).toEqual({ date: '2027-09-22', length: 2 })
    expect(read('5 may')).toEqual({ date: '2027-05-05', length: 2 })
    expect(read('2 minute')).toBeNull()
    expect(read('1st')).toBeNull()
    expect(read('jan')).toBeNull()
  })
  it('month-day', () => {
    expect(read('jan 5')).toEqual({ date: '2027-01-05', length: 2 })
    expect(read('january 5th 2027')).toEqual({ date: '2027-01-05', length: 3 })
    expect(read('march')).toBeNull()
  })
  it('month-lookup', () => {
    expect(MONTHS.sept).toBe(9)
    expect(read('5 constructor')).toBeNull()
    expect(read('tostring 5')).toBeNull()
  })
  it('year', () => {
    expect(read('25th dec')).toEqual({ date: '2026-12-25', length: 2 })
    expect(read('21 dec')).toEqual({ date: '2026-12-21', length: 2 })
    expect(read('20 dec')).toEqual({ date: '2027-12-20', length: 2 })
    expect(read('31st feb')).toBeNull()
    expect(read('29 feb', '2027-12-28')).toEqual({ date: '2028-02-29', length: 2 })
    expect(read('chicken')).toBeNull()
  })
  it('parse', () => {
    expect(parseSpokenDates('mince meat 1st Jan, chicken 2nd Jan', TODAY)).toEqual({
      found: [{ item: 'mince meat', date: '2027-01-01' }, { item: 'chicken', date: '2027-01-02' }], leftOver: '',
    })
    expect(parseSpokenDates('Lettuce 30/12 milk 2/1/27. Yoghurt today, cream tomorrow', TODAY).found).toEqual([
      { item: 'lettuce', date: '2026-12-30' }, { item: 'milk', date: '2027-01-02' },
      { item: 'yoghurt', date: '2026-12-28' }, { item: 'cream', date: '2026-12-29' },
    ])
    expect(parseSpokenDates('And then the bacon best before Jan 5 2027, salmon on Friday', TODAY).found).toEqual([
      { item: 'bacon', date: '2027-01-05' }, { item: 'salmon', date: '2027-01-01' },
    ])
    expect(parseSpokenDates('1st Jan 2nd Jan', TODAY)).toEqual({ found: [], leftOver: '' })
    expect(parseSpokenDates('2 minute noodles 3rd Jan', TODAY).found).toEqual([{ item: '2 minute noodles', date: '2027-01-03' }])
    expect(parseSpokenDates('', TODAY)).toEqual({ found: [], leftOver: '' })
  })
  it('no-commas', () => {
    expect(parseSpokenDates('Mince meat 1st of January chicken 2nd January', TODAY)).toEqual({
      found: [{ item: 'mince meat', date: '2027-01-01' }, { item: 'chicken', date: '2027-01-02' }], leftOver: '',
    })
  })
  it('left-over', () => {
    expect(parseSpokenDates('eggs, chicken 2nd Jan', TODAY)).toEqual({ found: [{ item: 'chicken', date: '2027-01-02' }], leftOver: 'eggs' })
    expect(parseSpokenDates('cheese sometime soon', TODAY)).toEqual({ found: [], leftOver: 'cheese sometime soon' })
    expect(parseSpokenDates('ham 31st Feb, the butter, chicken 2/1 and', TODAY)).toEqual({
      found: [{ item: 'chicken', date: '2027-01-02' }], leftOver: 'ham 31st feb, butter',
    })
  })
})
