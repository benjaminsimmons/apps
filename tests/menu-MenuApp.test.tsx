// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { parseHash } from '../src/shared/router.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { MenuApp, type MenuAppProps } from '../src/menu/MenuApp.tsx'
import { DATA_FILE } from '../src/menu/persist.ts'
import type { Listener } from '../src/shared/speech.ts'
import { exportJson, parseJson } from '../src/menu/transfer.ts'
import { emptyMenu, type MenuData } from '../src/menu/types.ts'
import { checkAll, sampleData, sampleMeal, sampleWeek } from './menu-fixtures.ts'

function memStore(data: MenuData | null): TextStore & { files: Map<string, string> } {
  const files = new Map<string, string>()
  if (data !== null) files.set(DATA_FILE, exportJson(data))
  return { kind: 'browser', label: 'This browser', files, read: async (n: string) => files.get(n) ?? null, write: async (n: string, t: string) => void files.set(n, t) }
}
const saved = (s: { files: Map<string, string> }): MenuData => parseJson(s.files.get(DATA_FILE) ?? '')
const noFetch: FetchLike = async () => { throw new Error('no network in tests') }
const props = (hash: string, extra: Partial<MenuAppProps> = {}): MenuAppProps => ({
  store: memStore(sampleData()), route: parseHash(hash), canUseFolder: false, onUseBrowser: vi.fn(), onUseFolder: vi.fn(),
  onUseDrive: null, geminiKey: '', onGeminiKey: vi.fn(), go: vi.fn(), fetchFn: noFetch, clock: () => new Date(2027, 0, 3, 9, 0), listener: null, ...extra,
})
const loaded = (): Promise<void> => waitFor(() => expect(screen.queryByText('Loading your meals…')).toBeNull())
const h1 = (): string | null => screen.getByRole('heading', { level: 1 }).textContent
const say = async (text: string): Promise<void> => {
  await userEvent.click(screen.getByLabelText('Foods and their dates'))
  await userEvent.paste(text)
  await userEvent.click(screen.getByRole('button', { name: 'Read the dates' }))
}

describe('MenuApp', () => {
  it('layout', async () => {
    const { container } = render(<MenuApp {...props('#/menu')} />)
    expect(container.querySelector('div.planner > header.topbar')).toBeTruthy()
    expect(container.querySelector('div.planner > div.planner-body > nav#menu-nav')).toBeTruthy()
    expect(container.querySelector('div.planner > div.planner-body > main#main.planner-main')).toBeTruthy()
    await loaded()
  })
  it('menu-drawer', async () => {
    const { container, rerender } = render(<MenuApp {...props('#/menu')} />)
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
    rerender(<MenuApp {...props('#/menu/guide')} />)
    expect(container.querySelector('div.planner')?.className).toBe('planner')
    expect(main()?.hasAttribute('inert')).toBe(false)
  })
  it('menu', async () => {
    const { container } = render(<MenuApp {...props('#/menu')} />)
    await loaded()
    const root = (): string | undefined => container.querySelector('div.planner')?.className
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
  it('hide-panel', async () => {
    localStorage.clear()
    const { container, unmount } = render(<MenuApp {...props('#/menu')} />)
    await loaded()
    const root = (): string | undefined => container.querySelector('div.planner')?.className
    expect(root()).toBe('planner')
    expect(screen.queryByRole('button', { name: 'Show menu' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Hide menu' }))
    expect(root()).toBe('planner nav-hidden')
    const show = screen.getByRole('button', { name: 'Show menu' })
    expect(show.className).toBe('nav-show secondary')
    expect(show.getAttribute('aria-controls')).toBe('menu-nav')
    expect(show.getAttribute('aria-expanded')).toBe('false')
    expect(container.querySelector('main#main > button.nav-show:first-child')).toBeTruthy()
    expect(document.activeElement).toBe(show)
    expect(localStorage.getItem('menu-nav-hidden')).toBe('true')
    unmount()
    const again = render(<MenuApp {...props('#/menu/shopping')} />)
    await loaded()
    expect(again.container.querySelector('div.planner')?.className).toBe('planner nav-hidden')
    await userEvent.click(screen.getByRole('button', { name: 'Show menu' }))
    expect(again.container.querySelector('div.planner')?.className).toBe('planner')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Hide menu' }))
    expect(localStorage.getItem('menu-nav-hidden')).toBe('false')
    localStorage.clear()
  })
  it('hidden-drawer', async () => {
    localStorage.setItem('menu-nav-hidden', 'true')
    const { container } = render(<MenuApp {...props('#/menu')} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(container.querySelector('div.planner')?.className).toBe('planner menu-open nav-hidden')
    localStorage.clear()
  })
  it('loading', () => {
    render(<MenuApp {...props('#/menu')} />)
    expect(screen.getByRole('status').textContent).toBe('Loading your meals…')
  })
  it('pages', async () => {
    for (const [hash, title] of [['#/menu', 'This week'], ['#/menu/somewhere', 'This week'], ['#/menu/pick', 'Pick meals'], ['#/menu/meals', 'Meals'],
      ['#/menu/meal/spag', 'Spaghetti bolognese'], ['#/menu/shopping', 'Shopping list'], ['#/menu/receipt', 'Scan a receipt'], ['#/menu/extras', 'Extra items'], ['#/menu/bulk', 'Change meals in bulk'], ['#/menu/dates', 'Best-before dates'],
      ['#/menu/transfer', 'Import and export'], ['#/menu/settings', 'Settings'], ['#/menu/guide', 'Menu planner user guide'],
      ['#/menu/how-it-works', 'How Menu planner works']]) {
      const r = render(<MenuApp {...props(hash)} />)
      await loaded()
      expect(h1(), hash).toBe(title)
      r.unmount()
    }
  })
  it('week-page', async () => {
    const s = memStore({ ...sampleData(), weeks: [sampleWeek({ bestBefore: { 'beef mince': '2027-01-06' } })] })
    render(<MenuApp {...props('#/menu', { store: s })} />)
    await loaded()
    expect(screen.queryByText('No best-before dates yet. Record them after shopping.')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Move Spaghetti bolognese later' }))
    await waitFor(() => expect(saved(s).weeks[0].mealIds).toEqual(['stirfry', 'spag', 'salad', 'fish']))
    expect(screen.getByText('In the order you set.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Sort by best-before dates' }))
    await waitFor(() => expect(saved(s).weeks[0]).toMatchObject({ mealIds: ['spag', 'stirfry', 'salad', 'fish'], byHand: false }))
  })
  it('pick-page', async () => {
    const s = memStore(sampleData())
    render(<MenuApp {...props('#/menu/pick', { store: s })} />)
    await loaded()
    expect(screen.getByText('4 of 7 picked')).toBeTruthy()
    await userEvent.click(screen.getByLabelText('Homemade pizza'))
    await waitFor(() => expect(saved(s).weeks[0].mealIds).toEqual(['spag', 'stirfry', 'salad', 'fish', 'pizza']))
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2027-01-11' } })
    await userEvent.click(screen.getByRole('button', { name: 'Start new week' }))
    await waitFor(() => expect(saved(s).weeks[0]).toMatchObject({ start: '2027-01-11', mealIds: [] }))
  })
  it('meals-page', async () => {
    const go = vi.fn()
    const s = memStore(sampleData())
    render(<MenuApp {...props('#/menu/meals', { go, store: s })} />)
    await loaded()
    await userEvent.type(screen.getByLabelText('New meal'), 'Tacos')
    await userEvent.click(screen.getByRole('button', { name: 'Add meal' }))
    expect(go).toHaveBeenCalledTimes(1)
    expect(String(go.mock.calls[0][0])).toMatch(/^#\/menu\/meal\/.+/)
    await waitFor(() => expect(saved(s).meals.at(-1)?.name).toBe('Tacos'))
    await userEvent.type(screen.getByLabelText('New meal'), 'tacos')
    await userEvent.click(screen.getByRole('button', { name: 'Add meal' }))
    expect(go).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('alert').textContent).toContain('There is already a meal with that name.')
  })
  it('meal-page', async () => {
    const go = vi.fn()
    const s = memStore(sampleData())
    render(<MenuApp {...props('#/menu/meal/pizza', { go, store: s })} />)
    await loaded()
    expect(Array.from(document.querySelectorAll('datalist option')).map((o) => o.getAttribute('value'))).toEqual(['ALDI', 'Coles'])
    await userEvent.type(screen.getByLabelText('Ingredient', { selector: '#new-ingredient-name' }), 'Ham')
    await userEvent.selectOptions(screen.getByLabelText('Aisle', { selector: '#new-ingredient-aisle' }), 'meat')
    await userEvent.click(screen.getByRole('button', { name: 'Add ingredient' }))
    await waitFor(() => expect(saved(s).meals[4].ingredients.at(-1)).toMatchObject({ name: 'Ham', aisle: 'meat' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete Cheese' }))
    await waitFor(() => expect(saved(s).meals[4].ingredients.map((i) => i.name)).toEqual(['Pizza bases', 'Ham']))
    await userEvent.click(screen.getByRole('button', { name: 'Change Ham' }))
    const edit = screen.getByLabelText('Amount', { selector: '#edit-ingredient-amount' })
    await userEvent.type(edit, '100 g')
    await userEvent.click(screen.getByRole('button', { name: 'Save ingredient' }))
    await waitFor(() => expect(saved(s).meals[4].ingredients[1].amount).toBe('100 g'))
    await userEvent.click(screen.getByText('Meal options'))
    await userEvent.clear(screen.getByLabelText('Meal name'))
    await userEvent.type(screen.getByLabelText('Meal name'), 'Pizza night')
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
    await waitFor(() => expect(saved(s).meals[4].name).toBe('Pizza night'))
    await userEvent.click(screen.getByRole('button', { name: 'Delete meal' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this meal' }))
    expect(go).toHaveBeenLastCalledWith('#/menu/meals')
    await waitFor(() => expect(saved(s).meals[4].deleted).toBe(true))
  })
  it('missing-meal', async () => {
    render(<MenuApp {...props('#/menu/meal/gone')} />)
    await loaded()
    expect(h1()).toBe('Meal not found')
    expect(screen.getByText('This meal no longer exists.')).toBeTruthy()
  })
  it('shopping-page', async () => {
    render(<MenuApp {...props('#/menu/shopping')} />)
    await loaded()
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['ALDI', 'Coles'])
  })
  it('dates-page', async () => {
    const s = memStore({ ...sampleData(), meals: checkAll(sampleData().meals) })
    render(<MenuApp {...props('#/menu/dates', { store: s })} />)
    await loaded()
    await say('chicken 5th Jan, mince 6th Jan, chips 4th Jan')
    expect(screen.getByRole('status').textContent).toBe('Saved: Chicken thighs Tue 5 Jan, Beef mince Wed 6 Jan, Oven chips Mon 4 Jan.')
    await waitFor(() => expect(saved(s).weeks[0].bestBefore).toEqual({ 'chicken thigh': '2027-01-05', 'beef mince': '2027-01-06', 'oven chip': '2027-01-04' }))
    expect(saved(s).weeks[0].mealIds).toEqual(['fish', 'stirfry', 'salad', 'spag'])
    expect((screen.getByLabelText('Chicken thighs') as HTMLInputElement).value).toBe('2027-01-05')
  })
  it('listener', async () => {
    const started: string[] = []
    const listener: Listener = {
      start(onText: (text: string) => void): void { started.push('start'); onText('mince 6th Jan') },
      stop(): void { started.push('stop') },
    }
    const s = memStore(sampleData())
    const r = render(<MenuApp {...props('#/menu/dates', { store: s, listener })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Speak the dates' }))
    expect(started).toEqual(['start'])
    await waitFor(() => expect(saved(s).weeks[0].bestBefore).toEqual({ 'beef mince': '2027-01-06' }))
    r.unmount()
    render(<MenuApp {...props('#/menu/dates')} />)
    await loaded()
    expect(screen.getByText(/^This browser cannot listen/)).toBeTruthy()
  })
  it('read-with-ai', async () => {
    const asked: string[] = []
    const fetchFn: FetchLike = async (_url, init) => {
      asked.push(String(init?.body ?? ''))
      const text = '[{"item":"the mince","date":"2027-01-01"}]'
      return { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }
    }
    const s = memStore(sampleData())
    const r = render(<MenuApp {...props('#/menu/dates', { store: s, geminiKey: 'test-key', fetchFn })} />)
    await loaded()
    await say('the mince is good till new years day')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini to read it' }))
    await waitFor(() => expect(saved(s).weeks[0].bestBefore).toEqual({ 'beef mince': '2027-01-01' }))
    expect(asked[0]).toContain('the mince is good till new years day')
    expect(asked[0]).toContain('Beef mince, Chicken thighs, Cos lettuce')
    const nothing: FetchLike = async () => ({ ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text: 'No dates.' }] } }] }) })
    r.unmount()
    render(<MenuApp {...props('#/menu/dates', { geminiKey: 'k', fetchFn: nothing })} />)
    await loaded()
    await say('cheese sometime')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini to read it' }))
    expect(await screen.findByText('Gemini could not find any dates in that. Try again with one food and its date at a time.')).toBeTruthy()
  })
  it('suggest-meals', async () => {
    const asked: string[] = []
    const reply = (text: string): FetchLike => async (_url, init) => {
      asked.push(String(init?.body ?? ''))
      return { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }
    }
    const go = vi.fn()
    const s = memStore(sampleData())
    const r = render(<MenuApp {...props('#/menu/meals', { go, store: s })} />)
    await loaded()
    expect(screen.getByText('To get meal ideas from Gemini, add your own Gemini key in Settings.')).toBeTruthy()
    r.unmount()
    const curry = '[{"name":"Lamb curry","ingredients":[{"name":"Lamb","amount":"500 g","shop":"aldi","aisle":"meat"}]}]'
    const r2 = render(<MenuApp {...props('#/menu/meals', { go, store: s, geminiKey: 'test-key', fetchFn: reply(curry) })} />)
    await loaded()
    await userEvent.click(screen.getByText('Suggest meals with Gemini'))
    await userEvent.type(screen.getByLabelText('What would you like?'), 'curry night')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Add Lamb curry' }))
    await waitFor(() => expect(saved(s).meals.at(-1)).toMatchObject({ name: 'Lamb curry', ingredients: [{ name: 'Lamb', amount: '500 g', shop: 'ALDI', aisle: 'meat' }] }))
    expect(go).not.toHaveBeenCalled()
    expect(asked[0]).toContain('curry night')
    expect(asked[0]).toContain('Spaghetti bolognese')
    r2.unmount()
    render(<MenuApp {...props('#/menu/meals', { geminiKey: 'k', fetchFn: reply('Sorry, no ideas.') })} />)
    await loaded()
    await userEvent.click(screen.getByText('Suggest meals with Gemini'))
    await userEvent.type(screen.getByLabelText('What would you like?'), 'anything')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(await screen.findByText('Gemini did not suggest any new meals. Try asking another way.')).toBeTruthy()
  })
  it('transfer-page', async () => {
    const blobs: Blob[] = []
    Object.assign(URL, { createObjectURL: (b: Blob) => { blobs.push(b); return 'blob:x' }, revokeObjectURL: () => undefined })
    const names: string[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download) })
    const go = vi.fn()
    const s = memStore(emptyMenu())
    render(<MenuApp {...props('#/menu/transfer', { go, store: s })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Download backup' }))
    expect(names[0]).toBe('menu-backup-2027-01-03.json')
    expect(await blobs[0].text()).toBe(exportJson(emptyMenu()))
    await userEvent.upload(screen.getByLabelText('Choose a backup file'), new File([exportJson(sampleData())], 'b.json', { type: 'application/json' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Restore backup' }))
    expect(screen.getAllByRole('status').map((e) => e.textContent)).toContain('Backup restored: 5 meals.')
    await waitFor(() => expect(saved(s).meals).toHaveLength(5))
    await userEvent.upload(screen.getByLabelText('Choose a backup file'), new File(['junk'], 'bad.json', { type: 'application/json' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Restore backup' }))
    const alerts = screen.getAllByRole('alert')
    expect(alerts).toHaveLength(1)
    expect(alerts[0].textContent).toBe('This file is not a Menu planner backup.')
    expect(go).not.toHaveBeenCalled()
    click.mockRestore()
  })
  it('sharing: without Drive, Settings says sharing needs Drive', async () => {
    render(<MenuApp {...props('#/menu/settings')} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 2, name: 'Share with someone' })).toBeTruthy()
    expect(screen.getByText('Sharing works through Google Drive. Choose Google Drive above, then come back here.')).toBeTruthy()
  })

  it('sharing: merges the other person\'s meals in and offers Sync now', async () => {
    // Made-up copy of another person's file; no real Google calls.
    const theirs = exportJson({ ...emptyMenu(), meals: [sampleMeal('x1', 'Their curry', [])] })
    const sharing = {
      load: vi.fn(() => Promise.resolve({ partners: [{ email: 'them@example.com', file: 'menu.json', fileId: 'F' }], sharedWith: [] })),
      share: vi.fn(), accept: vi.fn(), stop: vi.fn(), dismiss: vi.fn(), edit: vi.fn(), publish: vi.fn(),
      check: vi.fn(() => Promise.resolve({ sharing: { partners: [{ email: 'them@example.com', file: 'menu.json', fileId: 'F' }], sharedWith: [] }, copies: [{ email: 'them@example.com', mine: null, text: theirs }] })),
    }
    render(<MenuApp {...props('#/menu/settings', { sharing })} />)
    await loaded()
    expect(await screen.findByRole('button', { name: 'Sync now' })).toBeTruthy()
    await waitFor(() => expect(screen.getByText(/^Last synced at /)).toBeTruthy())
    expect(sharing.check).toHaveBeenCalled()
  })

  it('accept-page: the invite link opens Accept, which goes to Settings afterwards', async () => {
    const go = vi.fn()
    const sharing = {
      load: vi.fn(() => Promise.resolve({ partners: [], sharedWith: [] })),
      share: vi.fn(), stop: vi.fn(), dismiss: vi.fn(), edit: vi.fn(), publish: vi.fn(),
      accept: vi.fn(() => Promise.resolve({ partners: [], sharedWith: [] })),
      check: vi.fn(() => Promise.resolve({ sharing: { partners: [], sharedWith: [] }, copies: [] })),
    }
    render(<MenuApp {...props('#/menu/accept?file=F1&from=them%40example.com', { sharing, go })} />)
    await loaded()
    expect(h1()).toBe('Accept a shared Menu planner')
    expect(screen.getByText(/^them@example.com is sharing part of their Menu planner with you/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }))
    expect(sharing.accept).toHaveBeenCalledWith('F1', 'them@example.com', expect.any(Function), expect.any(Function))
    await waitFor(() => expect(go).toHaveBeenCalledWith('#/menu/settings'))
  })

  it('settings-page', async () => {
    const onGeminiKey = vi.fn()
    render(<MenuApp {...props('#/menu/settings', { onGeminiKey })} />)
    await loaded()
    expect(screen.getByText('This browser', { selector: 'strong' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Use Google Drive' })).toBeNull()
    await userEvent.type(screen.getByLabelText('Your Gemini key'), 'k1')
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(onGeminiKey).toHaveBeenCalledWith('k1')
  })
  it('messages', async () => {
    const failing: TextStore = { kind: 'browser', label: 'Test', read: async () => null, write: async () => { throw new Error('disk full') } }
    render(<MenuApp {...props('#/menu/meals', { store: failing })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Add meal' }))
    expect(screen.getByRole('alert').textContent).toContain('Give the meal a name.')
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('alert')).toBeNull()
    await userEvent.type(screen.getByLabelText('New meal'), 'Soup')
    await userEvent.click(screen.getByRole('button', { name: 'Add meal' }))
    await waitFor(() => expect(screen.getByText('Your last change could not be saved. Check where your meals are saved in Settings.')).toBeTruthy())
  })
  it('page-change', async () => {
    const full = sampleData()
    full.meals.push(sampleMeal('m6', 'Six', []), sampleMeal('m7', 'Seven', []), sampleMeal('m8', 'Eight', []))
    full.weeks = [sampleWeek({ mealIds: ['spag', 'stirfry', 'salad', 'fish', 'pizza', 'm6', 'm7'] })]
    const s = memStore(full)
    const r = render(<MenuApp {...props('#/menu/pick', { store: s })} />)
    await loaded()
    await userEvent.click(screen.getByLabelText('Eight'))
    expect(screen.getByRole('alert').textContent).toContain('Seven meals are picked already. Untick one first.')
    r.rerender(<MenuApp {...props('#/menu/guide', { store: s })} />)
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  })
  it('current', async () => {
    const r = render(<MenuApp {...props('#/menu')} />)
    await loaded()
    expect(document.querySelector('[aria-current="page"] .name')?.textContent).toBe('This week')
    r.unmount()
    const r2 = render(<MenuApp {...props('#/menu/meal/spag')} />)
    await loaded()
    expect(document.querySelector('[aria-current="page"] .name')?.textContent).toBe('Meals')
    expect(document.querySelector('.count')?.textContent).toBe('4/7')
    r2.unmount()
    render(<MenuApp {...props('#/menu/settings')} />)
    await loaded()
    expect(document.querySelector('[aria-current="page"] .name')?.textContent).toBe('Settings')
  })
  it('ai-panel', async () => {
    render(<MenuApp {...props('#/menu/transfer', { store: memStore(emptyMenu()) })} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 2, name: 'Ask an AI' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1 }).nextElementSibling?.querySelector('#ask-ai-title')).toBeTruthy()
    expect(screen.getByText((_, el) => el?.tagName === 'PRE' && (el.textContent ?? '').includes('schemas/menu.schema.json'))).toBeTruthy()
  })
  it('ai-pick', async () => {
    const s = memStore(sampleData())
    const file = sampleData()
    file.meals.push({ ...file.meals[0], id: 'gemini-soup', name: 'Gemini soup' })
    file.meals.push({ ...file.meals[0], id: 'gemini-stew', name: 'Gemini stew' })
    const gemini: FetchLike = async () => ({ ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text: '```json\n' + exportJson(file) + '\n```' }] } }] }) })
    render(<MenuApp {...props('#/menu/transfer', { store: s, geminiKey: 'k', fetchFn: gemini })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Meals: Gemini stew (new)' }))
    expect(screen.getAllByRole('checkbox', { name: /\((new|changed)\)$/ })).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: "Apply Gemini's changes" }))
    await waitFor(() => expect(saved(s).meals.map((m) => m.name)).toContain('Gemini soup'))
    expect(saved(s).meals.map((m) => m.name)).not.toContain('Gemini stew')
  })
  it('meal-recipe', async () => {
    const s = memStore(sampleData())
    render(<MenuApp {...props('#/menu/meal/pizza', { store: s })} />)
    await loaded()
    const recipe = screen.getByRole('heading', { level: 2, name: 'Recipe' }).closest('section')
    expect(recipe?.nextElementSibling?.textContent).toBe('Ingredients')
    expect(document.querySelector('section.meal')?.lastElementChild?.matches('details.list-tools')).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    await userEvent.type(screen.getByLabelText('Recipe', { selector: '#recipe-input' }), 'Heat the oven.')
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    await waitFor(() => expect(saved(s).meals.find((m) => m.id === 'pizza')?.recipe).toBe('Heat the oven.'))
    expect(document.querySelector('.recipe-text')?.textContent).toBe('Heat the oven.')
  })
  it('write-recipe', async () => {
    const asked: string[] = []
    const reply = (text: string): FetchLike => async (_url, init) => {
      asked.push(String(init?.body ?? ''))
      return { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }
    }
    const r = render(<MenuApp {...props('#/menu/meal/pizza')} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    expect(screen.queryByRole('button', { name: 'Write with Gemini' })).toBeNull()
    r.unmount()
    const s = memStore(sampleData())
    render(<MenuApp {...props('#/menu/meal/pizza', { store: s, geminiKey: 'test-key', fetchFn: reply(JSON.stringify({ ingredients: [{ name: 'pizza bases', amount: '2', aisle: 'bakery' }, { name: 'Mozzarella', amount: '200 g', aisle: 'dairy' }], method: ['1. Heat the oven.', '2. Bake.'] })) })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    const box = screen.getByLabelText('Recipe', { selector: '#recipe-input' }) as HTMLTextAreaElement
    await waitFor(() => expect(box.value).toBe('1. Heat the oven.\n2. Bake.'))
    expect(asked[0]).toContain('The meal: Homemade pizza')
    expect(asked[0]).toContain('Pizza bases (2)')
    expect(screen.getAllByRole('checkbox').map((c) => c.closest('label')?.textContent).filter((t) => t !== undefined)).toEqual(['Mozzarella (200 g)'])
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    await waitFor(() => expect(saved(s).meals.find((m) => m.id === 'pizza')?.recipe).toBe('1. Heat the oven.\n2. Bake.'))
    await waitFor(() => expect(saved(s).meals.find((m) => m.id === 'pizza')?.ingredients.map((i) => i.name)).toEqual(['Pizza bases', 'Cheese', 'Mozzarella']))
    expect(saved(s).meals.find((m) => m.id === 'pizza')?.ingredients[2]).toMatchObject({ amount: '200 g', shop: '', aisle: 'dairy' })
  })
  it('favourites', async () => {
    const s = memStore(sampleData())
    const r = render(<MenuApp {...props('#/menu/meals', { store: s })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Favourite: Homemade pizza' }))
    await waitFor(() => expect(saved(s).meals.find((m) => m.id === 'pizza')?.favourite).toBe(true))
    expect(r.container.querySelector('.meal-list li .name')?.textContent).toBe('Homemade pizza')
    r.unmount()
    const r2 = render(<MenuApp {...props('#/menu/pick', { store: s })} />)
    await loaded()
    expect(r2.container.querySelector('.pick-list li label')?.textContent).toBe('Homemade pizza Favourite')
    r2.unmount()
  })
  it('fill-week', async () => {
    const s = memStore(sampleData())
    const r = render(<MenuApp {...props('#/menu/pick', { store: s })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Pick a varied week' }))
    await waitFor(() => expect(saved(s).weeks.find((w) => w.id === 'this-week')?.mealIds).toEqual(['spag', 'stirfry', 'salad', 'fish', 'pizza']))
    expect(r.container.querySelector('p.picked-count')?.textContent).toBe('5 of 7 picked')
    expect(screen.getByRole('status').textContent).toMatch(/^Meals picked\./)
    r.unmount()
  })
  it('shops', async () => {
    const s = memStore(sampleData())
    const r = render(<MenuApp {...props('#/menu/settings', { store: s })} />)
    await loaded()
    expect(Array.from(r.container.querySelectorAll('ol.shop-list .name')).map((n) => n.textContent)).toEqual(['ALDI', 'Coles'])
    await userEvent.click(screen.getByRole('button', { name: 'Move Coles up' }))
    await userEvent.click(screen.getByRole('button', { name: 'Rename ALDI' }))
    await userEvent.clear(screen.getByLabelText('New name for ALDI'))
    await userEvent.type(screen.getByLabelText('New name for ALDI'), 'Aldi')
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
    await waitFor(() => expect(saved(s).meals.find((m) => m.id === 'spag')?.ingredients[0].shop).toBe('Aldi'))
    expect(Array.from(r.container.querySelectorAll('ol.shop-list .name')).map((n) => n.textContent)).toEqual(['Coles', 'Aldi'])
    r.unmount()
    const r2 = render(<MenuApp {...props('#/menu/meal/spag', { store: s })} />)
    await loaded()
    expect(Array.from(r2.container.querySelectorAll('datalist option')).slice(0, 2).map((o) => o.getAttribute('value'))).toEqual(['Coles', 'Aldi'])
    r2.unmount()
  })
  it('receipt', async () => {
    const s = memStore(sampleData())
    const asked: string[] = []
    const fetchFn: FetchLike = async (_url, init) => {
      asked.push(String(init?.body ?? ''))
      return { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text: '{"shop": "IGA", "items": ["Broccoli", "Milk"]}' }] } }] }) }
    }
    const r = render(<MenuApp {...props('#/menu/receipt', { store: s, geminiKey: 'test-key', fetchFn })} />)
    await loaded()
    await userEvent.click(screen.getByLabelText('Receipt text'))
    await userEvent.paste('BROCCOLI 2.49\nMILK 3.10')
    await userEvent.click(screen.getByRole('button', { name: 'Read the text with Gemini' }))
    await waitFor(() => expect((screen.getByLabelText('Shop') as HTMLInputElement).value).toBe('IGA'))
    expect(asked[0]).toContain('BROCCOLI 2.49')
    expect((screen.getByLabelText('What to do with line 1') as HTMLSelectElement).value).toBe('have:broccoli')
    expect((screen.getByLabelText('What to do with line 2') as HTMLSelectElement).value).toBe('extra')
    await userEvent.click(screen.getByRole('button', { name: 'Save these' }))
    await waitFor(() => expect(saved(s).weeks[0].have).toEqual(['broccoli']))
    expect(saved(s).extras?.map((x) => x.name + ' ' + x.shop)).toEqual(['Milk IGA'])
    expect(screen.getByRole('status').textContent).toBe('Saved. Ticked off the shopping list: 1. New extra items: 1.')
    r.unmount()
  })
  it('food-prefs', async () => {
    const s = memStore(sampleData())
    const r = render(<MenuApp {...props('#/menu/settings', { store: s })} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 2, name: 'Food preferences' })).toBeTruthy()
    await userEvent.type(screen.getByLabelText("Foods we don't eat"), 'cheese')
    await userEvent.click(screen.getByRole('button', { name: 'Save preferences' }))
    await waitFor(() => expect(saved(s).prefs?.[0]).toMatchObject({ avoid: ['cheese'], allergies: [], level: 'normal' }))
    expect('likes' in saved(s)).toBe(false)
    await userEvent.type(screen.getByLabelText('Preferences'), 'Keto')
    await userEvent.click(screen.getByRole('button', { name: 'Save preferences' }))
    await waitFor(() => expect(saved(s).likes?.[0]).toMatchObject({ id: 'household', text: 'Keto' }))
    r.unmount()
    const r2 = render(<MenuApp {...props('#/menu/meal/pizza', { store: s })} />)
    await loaded()
    expect(screen.getByRole('note').textContent).toBe('Clashes with your food preferences: cheese.')
    r2.unmount()
    const { container } = render(<MenuApp {...props('#/menu/meals', { store: s })} />)
    await loaded()
    expect([...container.querySelectorAll('.meal-list .clash')].map((e) => e.textContent)).toEqual(['Clashes with: cheese'])
  })
  it('shopping-edit', async () => {
    const s = memStore(sampleData())
    const { container } = render(<MenuApp {...props('#/menu/shopping', { store: s })} />)
    await loaded()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Have Rice' }))
    await waitFor(() => expect(saved(s).weeks[0].have).toEqual(['rice']))
    expect([...container.querySelectorAll('section.have .name')].map((e) => e.textContent)).toEqual(['Rice'])
    await userEvent.type(screen.getByLabelText('Add an item'), 'Milk')
    await userEvent.type(screen.getByLabelText('Shop'), 'ALDI')
    await userEvent.selectOptions(screen.getByLabelText('Aisle'), 'dairy')
    await userEvent.click(screen.getByRole('button', { name: 'Add to list' }))
    await waitFor(() => expect(saved(s).extras?.[0]).toMatchObject({ name: 'Milk', shop: 'ALDI', aisle: 'dairy' }))
    const milk = saved(s).extras?.[0].id ?? ''
    expect(saved(s).weeks[0].extras).toEqual([milk])
    await userEvent.click(screen.getByRole('button', { name: 'Remove Milk' }))
    await waitFor(() => expect(saved(s).weeks[0].extras).toEqual([]))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Put back Rice' }))
    await waitFor(() => expect(saved(s).weeks[0].have).toEqual([]))
  })
  it('extras-page', async () => {
    const s = memStore({ ...sampleData(), extras: [{ id: 'e1', updatedAt: '2020-01-01T00:00:00.000Z', name: 'Milk', shop: 'ALDI', aisle: 'dairy' }] })
    render(<MenuApp {...props('#/menu/extras', { store: s })} />)
    await loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Change Milk' }))
    const name = screen.getByLabelText('Item', { selector: '#edit-extra-name' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Oat milk')
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }))
    await waitFor(() => expect(saved(s).extras?.[0].name).toBe('Oat milk'))
    await userEvent.type(screen.getByLabelText('Item', { selector: '#new-extra-name' }), 'Bread')
    await userEvent.click(screen.getByRole('button', { name: 'Add item' }))
    await waitFor(() => expect(saved(s).extras?.map((x) => x.name)).toEqual(['Oat milk', 'Bread']))
    await userEvent.click(screen.getByRole('button', { name: 'Delete Bread' }))
    await waitFor(() => expect(saved(s).extras?.[1].deleted).toBe(true))
  })
  it('bulk-page', async () => {
    const asked: string[] = []
    const answer = JSON.stringify([{ kind: 'renameMeal', meal: 'spag', name: 'Veggie bolognese' }])
    const fetchFn: FetchLike = async (_url, init) => {
      asked.push(String(init?.body ?? ''))
      return { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text: answer }] } }] }) }
    }
    const old = sampleData()
    old.meals = old.meals.map((m) => ({ ...m, updatedAt: '2020-01-01T00:00:00.000Z' }))
    const s = memStore(old)
    render(<MenuApp {...props('#/menu/bulk', { store: s, geminiKey: 'test-key', fetchFn })} />)
    await loaded()
    await userEvent.type(screen.getByLabelText('What should change?'), 'no meat')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Make these changes' }))
    await waitFor(() => expect(saved(s).meals.find((m) => m.id === 'spag')?.name).toBe('Veggie bolognese'))
    expect(asked[0]).toContain('no meat')
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(saved(s).meals.find((m) => m.id === 'spag')?.name).toBe('Spaghetti bolognese'))
  })
})
