import { describe, expect, it } from 'vitest'
import { parseCsv, toCsv } from '../src/shared/csv.ts'

describe('csv', () => {
  it('to-csv-lines', () => {
    expect(toCsv(['a', 'b'], [['1', '2'], ['3', '4']])).toBe('a,b\n1,2\n3,4')
    expect(toCsv(['a'], [])).toBe('a')
  })
  it('to-csv-quotes', () => {
    expect(toCsv(['t'], [['He said "hi", then left']])).toBe('t\n"He said ""hi"", then left"')
    expect(toCsv(['t'], [['two\nlines']])).toBe('t\n"two\nlines"')
    expect(toCsv(['t'], [['plain']])).toBe('t\nplain')
  })
  it('parse-basic', () => {
    expect(parseCsv('a,b\n1,2')).toEqual([['a', 'b'], ['1', '2']])
  })
  it('parse-quotes', () => {
    expect(parseCsv('"x, y","say ""hi""\nz"')).toEqual([['x, y', 'say "hi"\nz']])
  })
  it('parse-line-endings', () => {
    expect(parseCsv('a,b\r\n1,2\r\n')).toEqual([['a', 'b'], ['1', '2']])
  })
  it('parse-empty', () => {
    expect(parseCsv('')).toEqual([])
    expect(parseCsv('a,,c')).toEqual([['a', '', 'c']])
  })
  it('round-trip', () => {
    const header = ['Title', 'Notes']
    const rows = [['Buy milk', 'two "litres", full cream'], ['Call Sam', 'line one\nline two'], ['', '']]
    expect(parseCsv(toCsv(header, rows))).toEqual([header, ...rows])
  })
})
