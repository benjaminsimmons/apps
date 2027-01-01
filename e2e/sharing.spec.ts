import { test, expect, type Page } from '@playwright/test'
import { madeFile } from './drive-upload.ts'

// Parts of the apps shared through Google Drive, on a made-up Drive: no request leaves this computer.
const ME = 'me@example.com'
const THEM = 'them@example.com'
const NOW = '2027-01-01T00:00:00.000Z'
const LATER = '2027-01-02T00:00:00.000Z'
const trip = (id: string, name: string, updatedAt = NOW) => ({ id, name, start: '2027-03-01', end: '2027-03-05', updatedAt })
const todo = (id: string, title: string, updatedAt = NOW) => ({ id, tripId: 't1', title, done: false, updatedAt })
const MINE = JSON.stringify({ version: 1, trips: [trip('t1', 'Lisbon'), trip('t2', 'Secret')], bookings: [], todos: [todo('d1', 'Pack')] })
const part = (more: object) => JSON.stringify({ version: 1, part: true, decide: false, keys: ['t1'], answers: [], records: {}, ...more })
const terms = (more: object = {}) => ({ choice: { all: false, keys: ['t1'] }, decide: false, got: [], answers: [], seen: [], ...more })
const sharing = (more: object, file = 'trip.json') => JSON.stringify({ partners: [{ email: THEM, file, fileId: 'THEIRS' }], sharedWith: [{ email: THEM, file, terms: terms(more) }] })

interface Made { id: string; name: string; owner: string; text: string }

/** Signs in to a made-up Drive holding `files`; gives back the files and the addresses they were shared with. */
async function drive(page: Page, files: Made[]): Promise<{ files: Made[]; shared: string[] }> {
  const shared: string[] = []
  await page.addInitScript(() => {
    for (const prefix of ['apps:', 'apps-test:']) {
      localStorage.setItem(prefix + 'storage', 'drive')
      localStorage.setItem(prefix + 'drive-sign-in', JSON.stringify({ token: 'made-up', expiresAt: Date.now() + 3_600_000 }))
    }
  })
  await page.route('https://www.googleapis.com/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const id = url.pathname.split('/files/')[1]?.split('/')[0]
    const file = files.find((f) => f.id === id)
    if (url.pathname.endsWith('/about')) return route.fulfill({ json: { user: { emailAddress: ME } } })
    if (url.pathname.endsWith('/permissions')) { shared.push((request.postDataJSON() as { emailAddress: string }).emailAddress); return route.fulfill({ json: {} }) }
    if (id === undefined && request.method() === 'POST') {
      const made = { id: 'N' + String(files.length), ...madeFile(request), owner: ME }
      files.push(made)
      return route.fulfill({ json: { id: made.id } })
    }
    if (id === undefined) {
      const name = /name='([^']*)'/.exec(url.searchParams.get('q') ?? '')?.[1]
      return route.fulfill({ json: { files: files.filter((f) => f.owner === ME && f.name === name).map((f) => ({ id: f.id })) } })
    }
    if (file === undefined) return route.fulfill({ status: 404, json: {} })
    if (request.method() === 'PATCH') { file.text = request.postData() ?? ''; return route.fulfill({ json: {} }) }
    return route.fulfill({ body: file.text })
  })
  return { files, shared }
}

test('tick one trip, share it, and only that trip is in the file they can read', async ({ page }) => {
  const made = await drive(page, [{ id: 'MINE', name: ME + '-trip-planner.json', owner: ME, text: MINE }])
  await page.goto('./trip/#/trip/settings')
  await page.getByLabel('Their Google address').fill('new@example.com')
  await page.getByRole('checkbox', { name: 'Lisbon' }).check()
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  await expect(page.getByText('Shared with new@example.com. Google has emailed them a link.')).toBeVisible()
  expect(made.shared).toEqual(['new@example.com'])
  const theirs = made.files.find((f) => f.name.endsWith('trip-planner-for-new@example.com.json'))
  expect(theirs?.text).toContain('Lisbon')
  expect(theirs?.text).not.toContain('Secret')
})

test('accept one change and refuse another, and the other person\'s file says so', async ({ page }) => {
  const made = await drive(page, [
    { id: 'MINE', name: ME + '-trip-planner.json', owner: ME, text: MINE },
    { id: 'THEIRS', name: 'theirs', owner: THEM, text: part({ records: { trips: [trip('t1', 'Porto', LATER)], todos: [todo('d1', 'Pack'), todo('d2', 'Tram', LATER)] } }) },
    { id: 'SHARING', name: 'sharing.json', owner: ME, text: sharing({ decide: true }) },
  ])
  await page.goto('./trip/#/trip/changes')
  await expect(page.getByRole('heading', { name: 'From ' + THEM + ' (2)' })).toBeVisible()
  await expect(page.getByText('Name: Lisbon, now Porto')).toBeVisible()
  await page.getByRole('button', { name: 'Accept Porto' }).click()
  await expect(page.getByText('Accepted Porto.')).toBeVisible()
  await page.getByRole('button', { name: 'Refuse Tram' }).click()
  await expect(page.getByText('No changes are waiting.')).toBeVisible()
  await expect.poll(() => made.files.find((f) => f.name.includes('-for-' + THEM))?.text ?? '').toMatch(/"id":"d2".*"ok":false/)
  const mine = made.files.find((f) => f.id === 'MINE')?.text ?? ''
  expect(mine).toContain('Porto')
  expect(mine).not.toContain('Tram')
})

test('a change of mine that waits for them is marked beside it, with who decides', async ({ page }) => {
  await drive(page, [
    { id: 'MINE', name: ME + '-trip-planner.json', owner: ME, text: MINE },
    { id: 'THEIRS', name: 'theirs', owner: THEM, text: part({ decide: true, answers: [{ collection: 'trips', id: 't1', at: 'before', ok: true }], records: { trips: [trip('t1', 'Lisbon')], todos: [] } }) },
    { id: 'SHARING', name: 'sharing.json', owner: ME, text: sharing({ got: ['t1'] }) },
  ])
  await page.goto('./trip/#/trip/trip/t1')
  await expect(page.getByText(THEM + ' decides on changes to this.')).toBeVisible()
  await expect(page.getByText('Waiting for ' + THEM)).toBeVisible()
  await expect(page.getByText('Accepted', { exact: true })).toBeVisible()
  if (process.env.SHOTS !== undefined) for (const width of [390, 1280]) { await page.setViewportSize({ width, height: 844 }); await page.screenshot({ path: `${process.env.SHOTS}/marks-${width}.png`, fullPage: true }) }
})

for (const [app, name] of [['planner', 'Planner'], ['menu', 'Menu planner'], ['exercise', 'Exercise planner'], ['trip', 'Trip planner'], ['retirement', 'Retirement planner']]) {
  test(`${name}'s sharing pages fit a phone and a computer and pass the accessibility checks`, async ({ page }) => {
    const { default: AxeBuilder } = await import('@axe-core/playwright')
    await drive(page, [
      ...(app === 'trip' ? [{ id: 'MINE', name: ME + '-trip-planner.json', owner: ME, text: MINE }] : []),
      { id: 'THEIRS', name: 'theirs', owner: THEM, text: part({ keys: ['t1', 'pages'], records: app === 'trip' ? { trips: [trip('t1', 'Porto', LATER)], todos: [todo('d2', 'Book the tram tour of the old town', LATER)] } : {} }) },
      { id: 'SHARING', name: 'sharing.json', owner: ME, text: sharing({ decide: true }, app + '.json') },
    ])
    for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
      await page.setViewportSize(size)
      for (const [view, text] of [['settings', 'Shared with'], ['changes', 'Shared changes'], ['accept?file=F&from=' + THEM, 'Accept a shared ' + name]]) {
        await page.goto('./#/' + app + '/' + view)
        await expect(page.getByRole('heading', { name: text })).toBeVisible()
        if (view === 'settings') { const person = page.locator('.share-person'); if (await person.getAttribute('open') === null) await person.locator('summary').click() }
        expect(await page.evaluate(() => document.documentElement.scrollWidth), view).toBeLessThanOrEqual(size.width)
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        expect(violations.map((v) => v.id), view).toEqual([])
        if (process.env.SHOTS !== undefined) await page.screenshot({ path: `${process.env.SHOTS}/${app}-${view.split('?')[0]}-${size.width}.png`, fullPage: true })
      }
    }
  })
}
