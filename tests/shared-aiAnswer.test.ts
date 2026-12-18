// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import {
  EMPTY_ANSWER, NOT_A_FILE, NOT_A_PAGE, PAGE_MAX, PAGE_POLICY,
  answerFileName, boxedPage, canParse, readAnswer, stripFences,
} from '../src/shared/aiAnswer.ts'

const isObject = canParse((text: string) => {
  const v: unknown = JSON.parse(text)
  if (typeof v !== 'object' || v === null) throw new Error('not an object')
  return v
})
const PAGE = '<!DOCTYPE html>\n<html><body><p>Hi & "you"</p></body></html>'

describe('aiAnswer', () => {
  it('fences', () => {
    expect(stripFences('```json\n{"a": 1}\n```\n')).toBe('{"a": 1}')
    expect(stripFences('  plain  ')).toBe('plain')
    expect(stripFences('  ```\nx\n  ```')).toBe('x')
  })
  it('can-parse', () => {
    expect(isObject('{"a": 1}')).toBe(true)
    expect(isObject('1')).toBe(false)
    expect(isObject('not json')).toBe(false)
  })
  it('file', () => {
    expect(readAnswer('change-data', '```json\n{"version": 1}\n```', isObject)).toEqual({ kind: 'file', text: '{"version": 1}' })
    expect(readAnswer('import-file', '{"version": 1}', isObject)).toEqual({ kind: 'file', text: '{"version": 1}' })
    expect(readAnswer('change-data', 'Here are your changes: ...', isObject)).toEqual({ kind: 'unreadable', message: NOT_A_FILE, text: 'Here are your changes: ...' })
    expect(readAnswer('change-data', '```\n```', isObject)).toEqual({ kind: 'unreadable', message: NOT_A_FILE })
    expect(NOT_A_FILE).toBe("Gemini's answer was not a file the app can read. Open it to see what Gemini said, or try asking again.")
  })
  it('page', () => {
    expect(readAnswer('build-screen', '```html\n' + PAGE + '\n```', isObject)).toEqual({ kind: 'page', html: PAGE })
    expect(readAnswer('build-screen', '<HTML><body></body></HTML>', isObject)).toEqual({ kind: 'page', html: '<HTML><body></body></HTML>' })
    expect(readAnswer('build-screen', '<p>only a piece</p>', isObject)).toEqual({ kind: 'unreadable', message: NOT_A_PAGE, text: '<p>only a piece</p>' })
    expect(readAnswer('build-screen', '<!doctype html><body>no end', isObject)).toEqual({ kind: 'unreadable', message: NOT_A_PAGE, text: '<!doctype html><body>no end' })
    expect(readAnswer('build-screen', '', isObject)).toEqual({ kind: 'unreadable', message: NOT_A_PAGE })
    expect(NOT_A_PAGE).toBe("Gemini's answer was not a web page the app can open. Open it to see what Gemini said, or try asking again.")
    const big = '<html>' + 'x'.repeat(PAGE_MAX) + '</html>'
    expect(readAnswer('build-screen', big, isObject).kind).toBe('unreadable')
    const fits = '<html>' + 'x'.repeat(PAGE_MAX - 13) + '</html>'
    expect(readAnswer('build-screen', fits, isObject).kind).toBe('page')
  })
  it('words', () => {
    expect(readAnswer('review-progress', '  You did well.  ', isObject)).toEqual({ kind: 'words', text: 'You did well.' })
    expect(readAnswer('review-progress', '   ', isObject)).toEqual({ kind: 'unreadable', message: EMPTY_ANSWER })
  })
  it('file-name', () => {
    expect(answerFileName('Menu planner', '2027-01-03')).toBe('menu-gemini-2027-01-03.json')
    expect(answerFileName('Exercise planner', '2027-01-03')).toBe('exercise-gemini-2027-01-03.json')
  })
  it('policy', () => {
    expect(PAGE_POLICY).toContain("default-src 'none'")
    expect(PAGE_POLICY).not.toMatch(/connect-src|https?:/)
  })
  it('boxed', () => {
    const doc = new DOMParser().parseFromString(boxedPage(PAGE), 'text/html')
    expect(doc.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content')).toBe(PAGE_POLICY)
    const frame = doc.querySelector('iframe')
    expect(frame?.getAttribute('sandbox')).toBe('allow-scripts allow-forms allow-modals allow-downloads')
    expect(frame?.getAttribute('sandbox')).not.toContain('allow-same-origin')
    expect(frame?.getAttribute('srcdoc')).toBe(PAGE)
    expect(boxedPage(PAGE)).toContain('&amp; &quot;you&quot;')
    expect(boxedPage(PAGE).startsWith('<!DOCTYPE html>')).toBe(true)
  })
})
