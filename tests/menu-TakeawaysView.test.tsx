// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { mapsLink, searchLink, type FoodPlace, type TakeawayFind } from '../src/menu/takeaways.ts'
import { searchUrl } from '../src/shared/geminiSources.ts'
import {
  TAKEAWAY_CAUTION, TAKEAWAY_MAPS_HINT, TAKEAWAY_NO_KEY, TAKEAWAY_SOURCES, TAKEAWAY_UNCHECKED, TAKEAWAY_WHERE_FIRST, TakeawaysView, type TakeawaysViewProps,
} from '../src/menu/TakeawaysView.tsx'

const spice: FoodPlace = { name: 'Spice House', kind: 'takeaway', food: 'Thai', address: '1 Made Up St', note: 'Quick and cheap' }
const corner: FoodPlace = { name: 'Corner Kitchen', kind: 'both', food: '', address: '', note: '' }
/** A search that found these places and named no sources. */
const only = (places: FoodPlace[]): TakeawayFind => ({ places, sources: [], searches: [] })
const props = (extra: Partial<TakeawaysViewProps> = {}): TakeawaysViewProps => ({ find: null, locate: null, ...extra })
const whereBox = (): HTMLInputElement => screen.getByLabelText('Where are you?')

function later<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve: (value: T) => void = () => undefined
  const promise = new Promise<T>((r) => { resolve = r })
  return { promise, resolve }
}

describe('TakeawaysView', () => {
  it('heading', () => {
    const { container } = render(<TakeawaysView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Takeaways nearby' }).id).toBe('view-title')
    expect(container.querySelector('section')?.getAttribute('aria-labelledby')).toBe('view-title')
    expect(container.querySelector('p.subtitle')?.textContent).toBe('Say where you are and what you feel like, then search Google Maps, or have Gemini look up restaurants and takeaway shops nearby on Google.')
  })
  it('where-box', () => {
    const { container } = render(<TakeawaysView {...props()} />)
    const box = whereBox()
    expect(box.id).toBe('takeaway-where')
    expect(box.getAttribute('type')).toBe('text')
    expect(box.hasAttribute('required')).toBe(false)
    expect(box.getAttribute('aria-describedby')).toBe('takeaway-where-hint')
    expect(container.querySelector('#takeaway-where-hint')?.textContent).toBe('A suburb, town or street, such as "Newtown, Sydney".')
    expect(box.closest('form')).toBeTruthy()
    expect(box.closest('div.field')).toBeTruthy()
  })
  it('locate', async () => {
    const { rerender } = render(<TakeawaysView {...props()} />)
    expect(screen.queryByRole('button', { name: 'Use my location' })).toBeNull()
    const wait = later<string>()
    rerender(<TakeawaysView {...props({ locate: () => wait.promise })} />)
    await userEvent.type(whereBox(), 'old text')
    await userEvent.click(screen.getByRole('button', { name: 'Use my location' }))
    const busy = screen.getByRole('button', { name: 'Finding you…' }) as HTMLButtonElement
    expect(busy.disabled).toBe(true)
    expect(busy.getAttribute('type')).toBe('button')
    wait.resolve('-33.8688, 151.2093')
    await waitFor(() => expect(whereBox().value).toBe('-33.8688, 151.2093'))
    rerender(<TakeawaysView {...props({ locate: () => Promise.reject(new Error('Not allowed here.')) })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Use my location' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Not allowed here.')
  })
  it('wanted-box', () => {
    render(<TakeawaysView {...props()} />)
    const box = screen.getByLabelText('What do you feel like?')
    expect(box.tagName).toBe('TEXTAREA')
    expect(box.id).toBe('takeaway-wanted')
  })
  it('error', async () => {
    render(<TakeawaysView {...props({ find: vi.fn() })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    const alert = screen.getByRole('alert')
    expect(alert.className).toBe('message')
    await userEvent.type(whereBox(), 'N')
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('ask', async () => {
    const wait = later<TakeawayFind>()
    const find = vi.fn(() => wait.promise)
    const { container } = render(<TakeawaysView {...props({ find })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(screen.getByRole('alert').textContent).toBe(TAKEAWAY_WHERE_FIRST)
    expect(find).not.toHaveBeenCalled()
    await userEvent.type(whereBox(), '  Newtown  ')
    await userEvent.type(screen.getByLabelText('What do you feel like?'), ' cheap Thai ')
    const button = screen.getByRole('button', { name: 'Ask Gemini' })
    expect(button.getAttribute('type')).toBe('submit')
    expect(button.getAttribute('aria-describedby')).toBe('takeaway-gemini-hint')
    expect(button.closest('div.actions')).toBeTruthy()
    expect(container.querySelector('#takeaway-gemini-hint')?.textContent).toBe('Sends where you are, what you feel like and your food preferences to Google. Most free Gemini keys do not include live Google search; Google Maps needs no key.')
    await userEvent.click(button)
    expect(find).toHaveBeenCalledWith('Newtown', 'cheap Thai')
    expect((screen.getByRole('button', { name: 'Asking Gemini…' }) as HTMLButtonElement).disabled).toBe(true)
    wait.resolve(only([spice]))
    expect(await screen.findByRole('heading', { level: 3, name: 'Spice House' })).toBeTruthy()
    expect(screen.queryByText(TAKEAWAY_NO_KEY)).toBeNull()
  })
  it('ask-error and ask-again', async () => {
    const find = vi.fn<(where: string, wanted: string) => Promise<TakeawayFind>>()
      .mockResolvedValueOnce(only([spice]))
      .mockRejectedValueOnce(new Error('Gemini is busy.'))
      .mockResolvedValueOnce(only([corner]))
    render(<TakeawaysView {...props({ find })} />)
    await userEvent.type(whereBox(), 'Newtown')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(await screen.findByRole('heading', { level: 3, name: 'Spice House' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Gemini is busy.')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(await screen.findByRole('heading', { level: 3, name: 'Corner Kitchen' })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 3, name: 'Spice House' })).toBeNull()
  })
  it('no-key', async () => {
    render(<TakeawaysView {...props()} />)
    expect(screen.queryByRole('button', { name: 'Ask Gemini' })).toBeNull()
    expect(screen.getByText(TAKEAWAY_NO_KEY).className).toBe('hint')
    await userEvent.type(whereBox(), 'Newtown{Enter}')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
  })
  it('maps-search', async () => {
    render(<TakeawaysView {...props()} />)
    expect(screen.queryByRole('link', { name: 'Search on Google Maps' })).toBeNull()
    await userEvent.type(whereBox(), '   ')
    expect(screen.queryByRole('link', { name: 'Search on Google Maps' })).toBeNull()
    await userEvent.clear(whereBox())
    await userEvent.type(whereBox(), 'Newtown')
    await userEvent.type(screen.getByLabelText('What do you feel like?'), 'Thai')
    const link = screen.getByRole('link', { name: 'Search on Google Maps' })
    expect(link.className, 'the main button of the page').toBe('button')
    expect(screen.queryByText(TAKEAWAY_MAPS_HINT)).toBeNull()
    expect(link.getAttribute('href')).toBe(searchLink('Newtown', 'Thai'))
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noreferrer')
    expect(link.closest('form')).toBeTruthy()
  })
  it('results', async () => {
    const { container } = render(<TakeawaysView {...props({ find: async () => only([spice, corner]) })} />)
    await userEvent.type(whereBox(), ' Newtown ')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Places near Newtown' })).toBeTruthy()
    expect(screen.getByText(TAKEAWAY_CAUTION).className).toBe('hint')
    const items = Array.from(container.querySelectorAll('ol > li'))
    expect(items).toHaveLength(2)
    expect(Array.from(items[0].querySelectorAll('p')).map((p) => p.textContent)).toEqual(['Takeaway · Thai', '1 Made Up St', 'Quick and cheap'])
    expect(Array.from(items[1].querySelectorAll('p')).map((p) => p.textContent)).toEqual(['Restaurant and takeaway'])
    const look = screen.getByRole('link', { name: 'Look up Spice House on Google Maps' })
    expect(look.getAttribute('href')).toBe(mapsLink(spice, 'Newtown'))
    expect(look.getAttribute('target')).toBe('_blank')
    expect(look.getAttribute('rel')).toBe('noreferrer')
    expect(screen.getByRole('link', { name: 'Look up Corner Kitchen on Google Maps' }).getAttribute('href')).toBe(mapsLink(corner, 'Newtown'))
    expect(container.querySelector('form ol')).toBeNull()
  })
  it('sources', async () => {
    const find = async (): Promise<TakeawayFind> => ({
      places: [spice],
      sources: [{ title: 'example.com', uri: 'https://example.com/spice' }],
      searches: ['thai takeaway near Newtown'],
    })
    render(<TakeawaysView {...props({ find })} />)
    await userEvent.type(whereBox(), 'Newtown')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Google sources' })).toBeTruthy()
    expect(screen.getByText(TAKEAWAY_SOURCES).className).toBe('hint')
    expect(screen.queryByText(TAKEAWAY_UNCHECKED)).toBeNull()
    const page = screen.getByRole('link', { name: 'example.com' })
    expect(page.getAttribute('href')).toBe('https://example.com/spice')
    expect(page.getAttribute('target')).toBe('_blank')
    expect(page.getAttribute('rel')).toBe('noreferrer')
    expect(page.closest('ul')?.getAttribute('aria-label')).toBe('Pages Gemini used')
    expect(screen.getByText('What Gemini searched Google for:')).toBeTruthy()
    const search = screen.getByRole('link', { name: 'thai takeaway near Newtown' })
    expect(search.getAttribute('href')).toBe(searchUrl('thai takeaway near Newtown'))
    expect(search.closest('ul')?.getAttribute('aria-label')).toBe('Searches Gemini made')
  })
  it('sources-none', async () => {
    render(<TakeawaysView {...props({ find: async () => only([spice]) })} />)
    await userEvent.type(whereBox(), 'Newtown')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Google sources' })).toBeTruthy()
    expect(screen.getByText(TAKEAWAY_UNCHECKED).className).toBe('hint')
    expect(screen.queryByText(TAKEAWAY_SOURCES)).toBeNull()
    expect(screen.queryByRole('list', { name: 'Pages Gemini used' })).toBeNull()
    expect(TAKEAWAY_UNCHECKED).toBe('Gemini did not search Google this time, so these places come from its memory and may not be real. Check each one on Google Maps.')
  })
})
