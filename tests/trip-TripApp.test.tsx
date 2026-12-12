// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { parseHash } from '../src/shared/router.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { BAD_IMPORT } from '../src/trip/importFile.ts'
import { DATA_FILE } from '../src/trip/persist.ts'
import { exportJson, parseJson } from '../src/trip/transfer.ts'
import { TripApp, type TripAppProps } from '../src/trip/TripApp.tsx'
import { emptyTrips, type TripData } from '../src/trip/types.ts'
import { sampleData } from './trip-fixtures.ts'

function memStore(data: TripData | null): TextStore & { files: Map<string, string> } {
  const files = new Map<string, string>()
  if (data !== null) files.set(DATA_FILE, exportJson(data))
  return { kind: 'browser', label: 'This browser', files, read: async (n: string) => files.get(n) ?? null, write: async (n: string, t: string) => void files.set(n, t) }
}
const noFetch: FetchLike = async () => { throw new Error('no network in tests') }
const props = (hash: string, extra: Partial<TripAppProps> = {}): TripAppProps => ({
  store: memStore(sampleData()), route: parseHash(hash), canUseFolder: false, onUseBrowser: vi.fn(), onUseFolder: vi.fn(),
  onUseDrive: null, geminiKey: '', onGeminiKey: vi.fn(), go: vi.fn(), fetchFn: noFetch, clock: () => new Date(2027, 0, 10, 9, 0), ...extra,
})
const loaded = () => waitFor(() => expect(screen.queryByText('Loading your trips…')).toBeNull())
const h1 = () => screen.getByRole('heading', { level: 1 }).textContent

describe('TripApp', () => {
  it('layout', async () => {
    const { container } = render(<TripApp {...props('#/trip')} />)
    expect(container.querySelector('div.planner > header.topbar')).toBeTruthy()
    expect(container.querySelector('div.planner > div.planner-body > nav#trip-menu')).toBeTruthy()
    expect(container.querySelector('div.planner > div.planner-body > main#main.planner-main')).toBeTruthy()
    await loaded()
  })
  it('menu-drawer', async () => {
    const { container, rerender } = render(<TripApp {...props('#/trip')} />)
    await loaded()
    const main = (): Element | null => container.querySelector('main#main')
    expect(main()?.getAttribute('tabindex')).toBe('-1')
    expect(main()?.hasAttribute('inert')).toBe(false)
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(main()?.hasAttribute('inert')).toBe(true)
    document.body.focus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(container.querySelector('div.planner')?.className).toBe('planner')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    fireEvent.click(container.querySelector('.backdrop') as Element)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    rerender(<TripApp {...props('#/trip/guide')} />)
    expect(container.querySelector('div.planner')?.className).toBe('planner')
    expect(main()?.hasAttribute('inert')).toBe(false)
  })
  it('menu', async () => {
    const { container } = render(<TripApp {...props('#/trip')} />)
    await loaded()
    const root = () => container.querySelector('div.planner')?.className
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(root()).toBe('planner menu-open')
    fireEvent.click(container.querySelector('.backdrop') as Element)
    expect(root()).toBe('planner')
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.keyboard('{Escape}')
    expect(root()).toBe('planner')
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.click(screen.getByRole('link', { name: 'Guide' }))
    expect(root()).toBe('planner')
  })
  it('loading', () => {
    render(<TripApp {...props('#/trip')} />)
    expect(screen.getByRole('status').textContent).toBe('Loading your trips…')
  })
  it('pages', async () => {
    for (const [hash, title] of [['#/trip/trip/snow', 'Snowdonia'], ['#/trip/new', 'New trip'], ['#/trip/transfer', 'Import and export'],
      ['#/trip/settings', 'Settings'], ['#/trip/guide', 'Trip planner user guide'], ['#/trip/how-it-works', 'How Trip planner works']]) {
      const r = render(<TripApp {...props(hash)} />)
      await loaded()
      expect(h1()).toBe(title)
      r.unmount()
    }
  })
  it('home', async () => {
    const r = render(<TripApp {...props('#/trip')} />)
    await loaded()
    expect(h1()).toBe('Lisbon')
    r.unmount()
    render(<TripApp {...props('#/trip', { store: memStore(emptyTrips()) })} />)
    await loaded()
    expect(h1()).toBe('New trip')
    expect(screen.getByText('Welcome. Make your first trip: give it a name and pick its first and last day.')).toBeTruthy()
  })
  it('trip-page', async () => {
    const go = vi.fn()
    const s = memStore(sampleData())
    render(<TripApp {...props('#/trip/trip/lis', { go, store: s })} />)
    await loaded()
    expect(screen.getByText('Trip options')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeTruthy()
    await userEvent.click(screen.getByLabelText('Order euros'))
    expect((screen.getByLabelText('Order euros') as HTMLInputElement).checked).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Delete trip' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this trip' }))
    expect(go).toHaveBeenLastCalledWith('#/trip')
    await waitFor(() => expect(parseJson(s.files.get(DATA_FILE) ?? '').trips[0].deleted).toBe(true))
  })
  it('missing-trip', async () => {
    render(<TripApp {...props('#/trip/trip/gone')} />)
    await loaded()
    expect(h1()).toBe('Trip not found')
    expect(screen.getByText('This trip no longer exists.')).toBeTruthy()
  })
  it('new-page', async () => {
    const go = vi.fn()
    render(<TripApp {...props('#/trip/new', { go })} />)
    await loaded()
    expect(screen.getByText('Give the trip a name and pick its first and last day.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Read the guide' }).getAttribute('href')).toBe('#/trip/guide')
    await userEvent.type(screen.getByLabelText('Trip name'), 'Porto')
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2027-05-01' } })
    await userEvent.click(screen.getByRole('button', { name: 'Make trip' }))
    expect(go).toHaveBeenCalledTimes(1)
    expect(String(go.mock.calls[0][0])).toMatch(/^#\/trip\/trip\/.+/)
    await userEvent.clear(screen.getByLabelText('Trip name'))
    await userEvent.click(screen.getByRole('button', { name: 'Make trip' }))
    expect(screen.getByRole('alert').textContent).toContain('Give the trip a name.')
  })
  it('booking-form', async () => {
    const r = render(<TripApp {...props('#/trip/trip/lis?booking=new&date=2027-01-23')} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 2, name: 'Add booking' })).toBeTruthy()
    expect((screen.getByLabelText('Date') as HTMLInputElement).value).toBe('2027-01-23')
    r.unmount()
    const r2 = render(<TripApp {...props('#/trip/trip/lis?booking=b3')} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 2, name: 'Change booking' })).toBeTruthy()
    expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe('Tram 28 tour')
    r2.unmount()
    render(<TripApp {...props('#/trip/trip/snow?booking=b3')} />)
    await loaded()
    expect(screen.queryByRole('heading', { level: 2, name: 'Change booking' })).toBeNull()
  })
  it('booking-actions', async () => {
    const go = vi.fn()
    const s = memStore(sampleData())
    const { rerender } = render(<TripApp {...props('#/trip/trip/lis', { go, store: s })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Add booking' }))
    expect(go).toHaveBeenLastCalledWith('#/trip/trip/lis?booking=new&date=2027-01-22')
    await userEvent.click(screen.getByRole('button', { name: /Tram 28 tour/ }))
    expect(go).toHaveBeenLastCalledWith('#/trip/trip/lis?booking=b3')
    rerender(<TripApp {...props('#/trip/trip/lis?booking=new&date=2027-01-24', { go, store: s })} />)
    await userEvent.type(screen.getByLabelText('Title'), 'Fado night')
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '21:00' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save booking' }))
    expect(go).toHaveBeenLastCalledWith('#/trip/trip/lis')
    await waitFor(() => expect(parseJson(s.files.get(DATA_FILE) ?? '').bookings.at(-1)?.title).toBe('Fado night'))
    rerender(<TripApp {...props('#/trip/trip/lis', { go, store: s })} />)
    const sun = screen.getAllByRole('listitem').find((li) => li.querySelector('h2')?.textContent === 'Sun 24 Jan')
    expect(within(sun as HTMLElement).getByRole('button', { name: /Fado night/ }).querySelector('.time')?.textContent).toBe('21:00')
  })
  it('booking-error', async () => {
    render(<TripApp {...props('#/trip/trip/lis?booking=new&date=2027-01-24')} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Save booking' }))
    const alerts = screen.getAllByRole('alert')
    expect(alerts).toHaveLength(1)
    expect(alerts[0].closest('aside.detail')).toBeTruthy()
    expect(alerts[0].textContent).toBe('Give the booking a title.')
  })
  it('read-email', async () => {
    const asked: string[] = []
    const fetchFn: FetchLike = async (_url, init) => {
      asked.push(String(init?.body ?? ''))
      const text = '{"type":"flight","title":"Flight home","date":"2027-01-25","time":"18:05","ref":"XYZ789"}'
      return { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }
    }
    render(<TripApp {...props('#/trip/trip/lis?booking=new&date=2027-01-22', { geminiKey: 'test-key', fetchFn })} />)
    await loaded()
    await userEvent.type(screen.getByLabelText('Booking confirmation email'), 'Your flight home XYZ789 leaves 25 Jan 18:05')
    await userEvent.click(screen.getByRole('button', { name: 'Read the email' }))
    await waitFor(() => expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe('Flight home'))
    expect((screen.getByLabelText('Date') as HTMLInputElement).value).toBe('2027-01-25')
    expect(asked[0]).toContain('Your flight home XYZ789')
  })
  it('read-email-none', async () => {
    const fetchFn: FetchLike = async () => ({ ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text: 'No booking.' }] } }] }) })
    render(<TripApp {...props('#/trip/trip/lis?booking=new', { geminiKey: 'k', fetchFn })} />)
    await loaded()
    await userEvent.type(screen.getByLabelText('Booking confirmation email'), 'Hello')
    await userEvent.click(screen.getByRole('button', { name: 'Read the email' }))
    expect(await screen.findByText('Gemini could not find a booking in that email. Fill in the form by hand.')).toBeTruthy()
    render(<TripApp {...props('#/trip/trip/lis?booking=new')} />)
    await waitFor(() => expect(screen.getByText(/add your own Gemini key in Settings/)).toBeTruthy())
  })
  it('transfer-page', async () => {
    const blobs: Blob[] = []
    Object.assign(URL, { createObjectURL: (b: Blob) => { blobs.push(b); return 'blob:x' }, revokeObjectURL: () => undefined })
    const names: string[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download) })
    const go = vi.fn()
    const s = memStore(emptyTrips())
    render(<TripApp {...props('#/trip/transfer', { go, store: s })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Download backup' }))
    expect(names[0]).toBe('trip-backup-2027-01-10.json')
    expect(await blobs[0].text()).toBe(exportJson(emptyTrips()))
    await userEvent.upload(screen.getByLabelText('Choose a backup file'), new File([exportJson(sampleData())], 'b.json', { type: 'application/json' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Restore backup' }))
    expect(screen.getByRole('status').textContent).toBe('Backup restored: 2 trips.')
    await waitFor(() => expect(parseJson(s.files.get(DATA_FILE) ?? '').trips).toHaveLength(2))
    await userEvent.click(screen.getByLabelText('Paste to import'))
    await userEvent.paste(JSON.stringify({ trip: { name: 'Porto', start: '2027-05-01', end: '2027-05-03' }, bookings: [{ title: 'Train', date: '2027-05-01' }] }))
    await userEvent.click(screen.getByRole('button', { name: 'Import trip' }))
    expect(screen.getByRole('status').textContent).toBe('Trip imported with 1 booking.')
    expect(go).not.toHaveBeenCalled()
    await userEvent.click(screen.getByLabelText('Paste to import'))
    await userEvent.paste('not a trip')
    await userEvent.click(screen.getByRole('button', { name: 'Import trip' }))
    const alerts = screen.getAllByRole('alert')
    expect(alerts).toHaveLength(1)
    expect(alerts[0].textContent).toBe(BAD_IMPORT)
    expect(screen.getByRole('button', { name: 'Import trip' }).nextElementSibling).toBe(alerts[0])
    click.mockRestore()
  })
  it('settings-page', async () => {
    const onGeminiKey = vi.fn()
    render(<TripApp {...props('#/trip/settings', { onGeminiKey })} />)
    await loaded()
    expect(screen.getByText('This browser', { selector: 'strong' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Use Google Drive' })).toBeNull()
    await userEvent.type(screen.getByLabelText('Your Gemini key'), 'k1')
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(onGeminiKey).toHaveBeenCalledWith('k1')
  })
  it('messages', async () => {
    const failing: TextStore = { kind: 'browser', label: 'Test', read: async () => null, write: async () => { throw new Error('disk full') } }
    render(<TripApp {...props('#/trip/new', { store: failing })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Make trip' }))
    expect(screen.getByRole('alert').textContent).toContain('Give the trip a name.')
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('alert')).toBeNull()
    await userEvent.type(screen.getByLabelText('Trip name'), 'Bath')
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2027-05-01' } })
    await userEvent.click(screen.getByRole('button', { name: 'Make trip' }))
    await waitFor(() => expect(screen.getByText('Your last change could not be saved. Check where your trips are saved in Settings.')).toBeTruthy())
  })
  it('page-change', async () => {
    const r = render(<TripApp {...props('#/trip/new')} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Make trip' }))
    expect(screen.getByRole('alert')).toBeTruthy()
    r.rerender(<TripApp {...props('#/trip/guide')} />)
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  })
  it('current', async () => {
    const r = render(<TripApp {...props('#/trip')} />)
    await loaded()
    expect(document.querySelector('[aria-current="page"] .name')?.textContent).toBe('Lisbon')
    r.unmount()
    render(<TripApp {...props('#/trip/settings')} />)
    await loaded()
    expect(document.querySelector('[aria-current="page"] .name')?.textContent).toBe('Settings')
  })
})
