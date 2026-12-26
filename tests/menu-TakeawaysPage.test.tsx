// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { FetchLike } from '../src/shared/driveStore.ts'
import type { PrefsInput } from '../src/menu/prefs.ts'
import type { GeoLike } from '../src/menu/myLocation.ts'
import { TAKEAWAY_NOTHING, takeawayPrompt } from '../src/menu/takeaways.ts'
import { TakeawaysPage } from '../src/menu/TakeawaysPage.tsx'

const prefs: PrefsInput = { avoid: ['onion'], allergies: ['peanuts'], level: 'simple' }
const noFetch: FetchLike = async () => { throw new Error('no network in tests') }

function geminiSays(text: string): { fetchFn: FetchLike; bodies: string[] } {
  const bodies: string[] = []
  const fetchFn: FetchLike = async (_url, init) => {
    bodies.push(String(init?.body ?? ''))
    return { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }
  }
  return { fetchFn, bodies }
}

const sentPrompt = (body: string): string => (JSON.parse(body) as { contents: { parts: { text: string }[] }[] }).contents[0].parts[0].text

describe('TakeawaysPage', () => {
  it('find', async () => {
    const { fetchFn, bodies } = geminiSays('[{"name": "Spice House", "kind": "takeaway", "food": "Thai", "address": "1 Made Up St", "note": "Has a peanut-free menu"}]')
    render(<TakeawaysPage prefs={prefs} geminiKey="test-key" fetchFn={fetchFn} geo={null} />)
    await userEvent.type(screen.getByLabelText('Where are you?'), 'Newtown')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(await screen.findByRole('heading', { level: 3, name: 'Spice House' })).toBeTruthy()
    expect(bodies).toHaveLength(1)
    expect(sentPrompt(bodies[0])).toBe(takeawayPrompt('Newtown', '', prefs))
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
