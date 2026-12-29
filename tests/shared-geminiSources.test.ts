import { describe, expect, it } from 'vitest'
import { SEARCHES_MAX, SOURCES_MAX, groundingOf, searchUrl } from '../src/shared/geminiSources.ts'

const reply = (groundingMetadata: unknown) => ({ candidates: [{ content: { parts: [{ text: 'x' }] }, groundingMetadata }] })

describe('geminiSources', () => {
  it('none', () => {
    expect(groundingOf({})).toEqual({ sources: [], searches: [] })
    expect(groundingOf(null)).toEqual({ sources: [], searches: [] })
    expect(groundingOf({ candidates: [] })).toEqual({ sources: [], searches: [] })
    expect(groundingOf(reply(undefined))).toEqual({ sources: [], searches: [] })
    expect(groundingOf(reply({}))).toEqual({ sources: [], searches: [] })
  })
  it('sources', () => {
    const got = groundingOf(reply({
      groundingChunks: [
        { web: { uri: 'https://example.com/a', title: ' Example A ' } },
        { maps: { uri: 'https://maps.google.com/?cid=1', title: 'Spice House' } },
        { web: { uri: 'https://example.com/a', title: 'Again' } },
        { web: { uri: 'http://plain.example.com/', title: 'Not https' } },
        { web: { uri: 'https://no-title.example.org/page' } },
        { other: {} },
        'junk',
      ],
    }))
    expect(got.sources).toEqual([
      { title: 'Example A', uri: 'https://example.com/a' },
      { title: 'Spice House', uri: 'https://maps.google.com/?cid=1' },
      { title: 'no-title.example.org', uri: 'https://no-title.example.org/page' },
    ])
  })
  it('sources-max', () => {
    const chunks = Array.from({ length: SOURCES_MAX + 3 }, (_, i) => ({ web: { uri: 'https://example.com/' + i, title: 'P' + i } }))
    expect(groundingOf(reply({ groundingChunks: chunks })).sources).toHaveLength(SOURCES_MAX)
    expect(SOURCES_MAX).toBe(10)
  })
  it('searches', () => {
    const got = groundingOf(reply({ webSearchQueries: [' thai near Newtown ', '', 'thai near Newtown', 7, 'pizza near Newtown'] }))
    expect(got.searches).toEqual(['thai near Newtown', 'pizza near Newtown'])
    const many = Array.from({ length: SEARCHES_MAX + 2 }, (_, i) => 'q' + i)
    expect(groundingOf(reply({ webSearchQueries: many })).searches).toHaveLength(SEARCHES_MAX)
    expect(SEARCHES_MAX).toBe(5)
  })
  it('search-url', () => {
    expect(searchUrl('thai near Newtown')).toBe('https://www.google.com/search?q=thai%20near%20Newtown')
  })
})
