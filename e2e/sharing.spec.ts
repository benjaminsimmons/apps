import { test, expect, type Page } from '@playwright/test'

// Trip planner and Retirement planner shared through Google Drive, on a made-up Drive: no request leaves this computer.
const ME = 'me@example.com'
const THEM = 'them@example.com'
const NOW = '2027-01-01T00:00:00.000Z'
const TRIPS = JSON.stringify({ version: 1, trips: [{ id: 't1', name: 'Lisbon', start: '2027-03-01', end: '2027-03-05', updatedAt: NOW }], bookings: [], todos: [] })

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
      const made = { id: 'N' + String(files.length), name: (request.postDataJSON() as { name: string }).name, owner: ME, text: '' }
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

test('share trips from Settings, and see the other person\'s trips come in', async ({ page }) => {
  const made = await drive(page, [
    { id: 'MINE', name: ME + '-trip-planner.json', owner: ME, text: JSON.stringify({ version: 1, trips: [], bookings: [], todos: [] }) },
    { id: 'THEIRS', name: THEM + '-trip-planner.json', owner: THEM, text: TRIPS },
    { id: 'SHARING', name: 'sharing.json', owner: ME, text: JSON.stringify({ partners: [{ email: THEM, file: 'trip.json', fileId: 'THEIRS' }], sharedWith: [], ended: [THEM] }) },
  ])
  await page.goto('./#/trip/settings')
  await expect(page.getByRole('heading', { name: 'You see changes from' })).toBeVisible()
  // The note is from Menu planner, so it is not shown here.
  await expect(page.getByText('stopped sharing their')).toHaveCount(0)
  await page.getByLabel('Their Google address').fill('new@example.com')
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  await expect(page.getByText('Shared with new@example.com. Google has emailed them a link.')).toBeVisible()
  expect(made.shared).toEqual(['new@example.com'])
  await page.goto('./#/trip')
  await expect(page.getByRole('heading', { level: 1, name: 'Lisbon' })).toBeVisible()
  await expect.poll(() => made.files.find((f) => f.id === 'MINE')?.text ?? '').toContain('Lisbon')
  expect(made.files.find((f) => f.id === 'THEIRS')?.text).toBe(TRIPS)
})

test('the sharing pages fit a phone and a computer and pass the accessibility checks', async ({ page }) => {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  await drive(page, [{ id: 'SHARING', name: 'sharing.json', owner: ME, text: JSON.stringify({ partners: [], sharedWith: [{ email: THEM, file: 'trip.json' }, { email: THEM, file: 'retirement.json' }] }) }])
  for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    await page.setViewportSize(size)
    for (const [hash, text] of [
      ['trip/settings', 'Shared with'], ['retirement/settings', 'Shared with'],
      ['trip/accept?file=F&from=' + THEM, 'Accept a shared Trip planner'], ['retirement/accept?file=F&from=' + THEM, 'Accept a shared Retirement planner'],
    ]) {
      await page.goto('./#/' + hash)
      await expect(page.getByRole('heading', { name: text })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth), hash).toBeLessThanOrEqual(size.width)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      expect(violations.map((v) => v.id), hash).toEqual([])
      if (process.env.SHOTS !== undefined) await page.screenshot({ path: `${process.env.SHOTS}/${hash.split('?')[0].replace('/', '-')}-${size.width}.png`, fullPage: true })
    }
  }
})
