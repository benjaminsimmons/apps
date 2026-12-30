// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { FetchLike } from '../src/shared/driveStore.ts'
import type { PrefsInput } from '../src/menu/prefs.ts'
import type { GeoLike } from '../src/menu/myLocation.ts'
import { TAKEAWAY_NOTHING, TAKEAWAY_TRY_MAPS, takeawayPrompt } from '../src/menu/takeaways.ts'
import { GEMINI_NO_SEARCH, GEMINI_SEARCH_LIMIT, GEMINI_UNREACHABLE } from '../src/shared/gemini.ts'
import { TakeawaysPage } from '../src/menu/TakeawaysPage.tsx'

const prefs: PrefsInput = { avoid: ['onion'], allergies: ['peanuts'], level: 'simple' }
const noFetch: FetchLike = async () => { throw new Error('no network in tests') }

function geminiSays(text: string, groundingMetadata?: unknown): { fetchFn: FetchLike; bodies: string[] } {
  const bodies: string[] = []
  const fetchFn: FetchLike = async (_url, init) => {
    bodies.push(String(init?.body ?? ''))
    return { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text }] }, groundingMetadata }] }) }
  }
  return { fetchFn, bodies }
}

type Sent = { contents: { parts: { text: string }[] }[]; tools?: unknown }
const sent = (body: string): Sent => JSON.parse(body) as Sent
const SPICE = '[{"name": "Spice House", "kind": "takeaway", "food": "Thai", "address": "1 Made Up St", "note": "Has a peanut-free menu"}]'

describe('TakeawaysPage', () => {
  it('find', async () => {
    const { fetchFn, bodies } = geminiSays(SPICE, {
      webSearchQueries: ['thai takeaway near Newtown'],
      groundingChunks: [{ web: { uri: 'https://example.com/spice', title: 'example.com' } }],
    })
    render(<TakeawaysPage prefs={prefs} geminiKey="test-key" fetchFn={fetchFn} geo={null} />)
    await userEvent.type(screen.getByLabelText('Where are you?'), 'Newtown')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(await screen.findByRole('heading', { level: 3, name: 'Spice House' })).toBeTruthy()
    expect(bodies).toHaveLength(1)
    expect(sent(bodies[0]).contents[0].parts[0].text).toBe(takeawayPrompt('Newtown', '', prefs))
    expect(sent(bodies[0]).tools).toEqual([{ google_search: {} }])
    expect(screen.getByRole('link', { name: 'example.com' }).getAttribute('href')).toBe('https://example.com/spice')
    expect(screen.getByRole('link', { name: 'thai takeaway near Newtown' })).toBeTruthy()
  })
  it('find-from-my-location', async () => {
    const { fetchFn, bodies } = geminiSays(SPICE)
    const geo: GeoLike = { getCurrentPosition(success) { success({ coords: { latitude: -33.86882, longitude: 151.20929 } }) } }
    render(<TakeawaysPage prefs={prefs} geminiKey="test-key" fetchFn={fetchFn} geo={geo} />)
    await userEvent.click(screen.getByRole('button', { name: 'Use my location' }))
    await waitFor(() => expect((screen.getByLabelText('Where are you?') as HTMLInputElement).value).toBe('-33.8688, 151.2093'))
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(await screen.findByRole('heading', { level: 3, name: 'Spice House' })).toBeTruthy()
    expect(sent(bodies[0]).contents[0].parts[0].text).toBe(takeawayPrompt('-33.8688, 151.2093', '', prefs))
    expect(sent(bodies[0]).tools).toEqual([{ google_search: {} }])
  })
  it('find-no-search', async () => {
    const fetchFn: FetchLike = async () => ({
      ok: false, status: 400, text: async () => '', json: async () => ({ error: { code: 400, message: 'Search Grounding is not supported.' } }),
    })
    render(<TakeawaysPage prefs={prefs} geminiKey="test-key" fetchFn={fetchFn} geo={null} />)
    await userEvent.type(screen.getByLabelText('Where are you?'), 'Newtown')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect((await screen.findByRole('alert')).textContent)
      .toBe(GEMINI_NO_SEARCH + '\nGoogle said: Search Grounding is not supported.\n' + TAKEAWAY_TRY_MAPS)
    expect(screen.getByRole('link', { name: 'Search on Google Maps' })).toBeTruthy()
  })
  it('find-search-limit: a refusal says a free key may not include search, gives the reason and points to Google Maps', async () => {
    const fetchFn: FetchLike = async () => ({ ok: false, status: 429, text: async () => '', json: async () => ({ error: { message: 'Quota exceeded, limit: 0' } }) })
    render(<TakeawaysPage prefs={prefs} geminiKey="test-key" fetchFn={fetchFn} geo={null} />)
    await userEvent.type(screen.getByLabelText('Where are you?'), 'Newtown')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect((await screen.findByRole('alert')).textContent).toBe(GEMINI_SEARCH_LIMIT + '\nGoogle said: Quota exceeded, limit: 0\n' + TAKEAWAY_TRY_MAPS)
  })
  it('find-other-errors', async () => {
    const fetchFn: FetchLike = async () => { throw new Error('offline') }
    render(<TakeawaysPage prefs={prefs} geminiKey="test-key" fetchFn={fetchFn} geo={null} />)
    await userEvent.type(screen.getByLabelText('Where are you?'), 'Newtown')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect((await screen.findByRole('alert')).textContent).toBe(GEMINI_UNREACHABLE)
  })
  it('find-nothing', async () => {
    const { fetchFn } = geminiSays('[]')
    render(<TakeawaysPage prefs={prefs} geminiKey="test-key" fetchFn={fetchFn} geo={null} />)
    await userEvent.type(screen.getByLabelText('Where are you?'), 'Newtown')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect((await screen.findByRole('alert')).textContent).toBe(TAKEAWAY_NOTHING)
  })
  it('find-no-key', async () => {
    render(<TakeawaysPage prefs={prefs} geminiKey="" fetchFn={noFetch} geo={null} />)
    expect(screen.queryByRole('button', { name: 'Ask Gemini' })).toBeNull()
    await userEvent.type(screen.getByLabelText('Where are you?'), 'Newtown')
    expect(screen.getByRole('link', { name: 'Search on Google Maps' })).toBeTruthy()
  })
  it('geo', async () => {
    const { rerender } = render(<TakeawaysPage prefs={prefs} geminiKey="" fetchFn={noFetch} geo={null} />)
    expect(screen.queryByRole('button', { name: 'Use my location' })).toBeNull()
    rerender(<div />)
    const geo: GeoLike = { getCurrentPosition(success) { success({ coords: { latitude: -33.86882, longitude: 151.20929 } }) } }
    rerender(<TakeawaysPage prefs={prefs} geminiKey="" fetchFn={noFetch} geo={geo} />)
    await userEvent.click(screen.getByRole('button', { name: 'Use my location' }))
    await waitFor(() => expect((screen.getByLabelText('Where are you?') as HTMLInputElement).value).toBe('-33.8688, 151.2093'))
  })
  it('geo-default', () => {
    render(<TakeawaysPage prefs={prefs} geminiKey="" fetchFn={noFetch} />)
    expect(screen.queryByRole('button', { name: 'Use my location' })).toBeNull()
  })
})
