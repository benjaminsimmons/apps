import { test, expect, type BrowserContext, type Page } from '@playwright/test'

// Google Drive, made up: the tests never reach Google. `down` makes every call fail, as with no internet.
async function fakeDrive(context: BrowserContext) {
  const files = new Map<string, string>()
  const drive = { files, down: false }
  await context.route(/googleapis\.com/, async (route) => {
    const request = route.request()
    const url = decodeURIComponent(request.url().replace(/\+/g, ' '))
    if (drive.down) return route.abort('internetdisconnected')
    if (url.includes('/about')) return route.fulfill({ json: { user: { emailAddress: 'me@example.com' } } })
    if (url.includes('q=')) {
      const name = /name\s*=\s*'([^']+)'/.exec(url)?.[1] ?? ''
      return route.fulfill({ json: { files: files.has(name) ? [{ id: 'id-' + name, name }] : [] } })
    }
    const id = /files\/id-([^?/]+)/.exec(url)?.[1]
    if (id !== undefined && url.includes('alt=media')) return route.fulfill({ body: files.get(id) ?? '' })
    const body = request.postData() ?? ''
    if (id !== undefined) { files.set(id, body); return route.fulfill({ json: { id: 'id-' + id } }) }
    const name = /"name"\s*:\s*"([^"]+)"/.exec(body)?.[1]
    if (name !== undefined) {
      const text = body.split('\r\n\r\n')[2]?.replace(/\r\n--[^\r\n]*--\s*$/, '') ?? ''
      files.set(name, text)
      return route.fulfill({ json: { id: 'id-' + name } })
    }
    return route.fulfill({ json: {} })
  })
  return drive
}
const signedIn = (page: Page) => page.addInitScript(() => {
  window.localStorage.setItem('apps:storage', 'drive')
  if (window.sessionStorage.getItem('signed-out') === null) {
    window.localStorage.setItem('apps:drive-sign-in', JSON.stringify({ token: 'made-up', expiresAt: Date.now() + 3_600_000 }))
  }
})
const FILE = 'me@example.com-planner.json'
const add = async (page: Page, title: string) => {
  await page.getByLabel('Add a task').fill(title)
  await page.getByLabel('Add a task').press('Enter')
  await expect(page.getByRole('button', { name: title, exact: true })).toBeVisible()
}

test('changes made with no internet are kept after closing, and reach Google Drive when it returns', async ({ page, context }) => {
  const drive = await fakeDrive(context)
  await signedIn(page)
  await page.goto('./planner/#/planner/list/tasks')
  await add(page, 'Made online')
  await expect.poll(() => drive.files.get(FILE) ?? '').toContain('Made online')
  await expect(page.locator('.save-state')).toHaveText('Synced')
  // The app itself is kept by the service worker, so it opens with no internet.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))

  drive.down = true
  await context.setOffline(true)
  await expect(page.locator('.sync-line')).toContainText('No internet connection')
  await add(page, 'Made offline')
  await expect(page.locator('.save-state')).toHaveText('Waiting to sync')

  await page.close()
  const later = await context.newPage()
  await signedIn(later)
  await later.goto('./planner/#/planner/list/tasks')
  await expect(later.getByRole('button', { name: 'Made online', exact: true })).toBeVisible()
  await expect(later.getByRole('button', { name: 'Made offline', exact: true })).toBeVisible()
  expect(drive.files.get(FILE)).not.toContain('Made offline')
  if (process.env.SHOTS !== undefined) {
    await later.screenshot({ path: process.env.SHOTS + '/offline-desktop.png' })
    await later.setViewportSize({ width: 390, height: 844 })
    await later.waitForTimeout(500)
    await later.screenshot({ path: process.env.SHOTS + '/offline-phone.png' })
    await later.setViewportSize({ width: 1280, height: 720 })
  }

  drive.down = false
  await context.setOffline(false)
  await expect.poll(() => drive.files.get(FILE) ?? '').toContain('Made offline')
  await expect(later.locator('.save-state')).toHaveText('Synced')
  await expect(later.locator('.sync-line')).toHaveCount(0)
})

test('when the sign-in has run out, changes wait on this device and Sync signs in', async ({ page, context }) => {
  const drive = await fakeDrive(context)
  await signedIn(page)
  await page.goto('./menu/#/menu/meals')
  await page.getByLabel('New meal').fill('Pumpkin soup')
  await page.getByRole('button', { name: 'Add meal' }).click()
  await expect.poll(() => drive.files.get('me@example.com-menu-planner.json') ?? '').toContain('Pumpkin soup')
  await page.evaluate(() => { window.localStorage.removeItem('apps:drive-sign-in'); window.sessionStorage.setItem('signed-out', '1') })
  await page.reload()
  await page.goto('./menu/#/menu/meals')
  await expect(page.locator('ul.meal-list')).toContainText('Pumpkin soup')
  await page.getByLabel('New meal').fill('Leek pie')
  await page.getByRole('button', { name: 'Add meal' }).click()
  await expect(page.getByRole('alert')).toContainText('your changes are saved on this device')
  if (process.env.SHOTS !== undefined) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(500)
    await page.screenshot({ path: process.env.SHOTS + '/signed-out-phone.png' })
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.screenshot({ path: process.env.SHOTS + '/signed-out-desktop.png' })
  }
  await context.route(/accounts\.google\.com/, (route) => route.fulfill({ body: 'Sign in' }))
  await page.getByRole('button', { name: 'Sync now' }).click()
  await page.waitForURL(/accounts\.google\.com/)
})

test('a sign-in that has run out renews itself: on opening, and at the next page after typing, with nothing lost', async ({ page, context }) => {
  const drive = await fakeDrive(context)
  const asked: URL[] = []
  let refuse = false
  await context.route(/accounts\.google\.com/, (route) => {
    const url = new URL(route.request().url())
    asked.push(url)
    const answer = refuse ? 'error=interaction_required' : 'access_token=renewed&token_type=Bearer&expires_in=3599'
    return route.fulfill({ status: 302, headers: { location: (url.searchParams.get('redirect_uri') ?? '') + '#' + answer + '&state=' + encodeURIComponent(url.searchParams.get('state') ?? '') } })
  })
  const runOut = () => page.evaluate(() => { window.localStorage.setItem('apps:drive-sign-in', JSON.stringify({ token: 'made-up', expiresAt: Date.now() - 1000 })) })
  await page.goto('./#/privacy')
  await page.evaluate(() => {
    window.localStorage.setItem('apps:storage', 'drive')
    window.localStorage.setItem('apps:drive-account', 'me@example.com')
  })
  await runOut()
  await page.goto('./planner/#/planner/list/tasks')
  await expect.poll(() => asked.length).toBe(1)
  await expect(page).toHaveURL(/#\/planner\/list\/tasks$/)
  expect(asked[0].searchParams.get('prompt')).toBe('none')
  await expect(page.getByRole('button', { name: 'Reconnect Google Drive' })).toHaveCount(0)
  await add(page, 'After opening')
  await expect.poll(() => drive.files.get(FILE) ?? '').toContain('After opening')

  // It runs out in the middle of an edit: the page stays while the box holds something typed.
  await runOut()
  await add(page, 'While run out')
  await page.getByLabel('Add a task').fill('Half typed')
  await page.waitForTimeout(1500)
  expect(asked).toHaveLength(1)
  await expect(page.getByLabel('Add a task')).toHaveValue('Half typed')
  await page.getByLabel('Add a task').press('Enter')
  await page.goto('./planner/#/planner/settings')
  await expect.poll(() => asked.length).toBe(2)
  await expect(page).toHaveURL(/#\/planner\/settings$/)
  await expect.poll(() => drive.files.get(FILE) ?? '').toContain('Half typed')
  expect(drive.files.get(FILE)).toContain('While run out')

  // Google needs an answer: the button shows, and nothing goes round.
  refuse = true
  await runOut()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Reconnect Google Drive' })).toBeVisible()
  expect(asked).toHaveLength(3)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Reconnect Google Drive' })).toBeVisible()
  await page.waitForTimeout(1000)
  expect(asked).toHaveLength(3)
})

test('a change waiting in one app is sent when another app is opened', async ({ page, context }) => {
  const drive = await fakeDrive(context)
  await signedIn(page)
  await page.goto('./planner/#/planner/list/tasks')
  await add(page, 'Made online')
  await expect.poll(() => drive.files.get(FILE) ?? '').toContain('Made online')
  drive.down = true
  await add(page, 'Waiting to go')
  await expect(page.locator('.save-state')).toHaveText('Waiting to sync')
  await page.close()

  drive.down = false
  const later = await context.newPage()
  await signedIn(later)
  await later.goto('./menu/#/menu')
  await expect.poll(() => drive.files.get(FILE) ?? '').toContain('Waiting to go')
  expect(drive.files.get(FILE)).toContain('Made online')
})
