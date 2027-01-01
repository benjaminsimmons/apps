import { test, expect, type BrowserContext, type Page } from '@playwright/test'

// Google Drive and GitHub, made up: the tests never reach either.
const FILE = 'me@example.com-planner.json'
async function fakeDrive(context: BrowserContext) {
  const files = new Map<string, string>()
  await context.route(/googleapis\.com/, async (route) => {
    const request = route.request()
    const url = decodeURIComponent(request.url().replace(/\+/g, ' '))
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
    if (name !== undefined) files.set(name, body.split('\r\n\r\n')[2]?.replace(/\r\n--[^\r\n]*--\s*$/, '') ?? '')
    return route.fulfill({ json: { id: 'id-' + (name ?? '') } })
  })
  return files
}
async function fakeGithub(context: BrowserContext) {
  const github = { token: 'good-token', text: null as string | null }
  await context.route('https://api.github.com/repos/octo-org/planner-data/contents/planner-cloud.json', async (route) => {
    const request = route.request()
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, Authorization' }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    if (request.headers().authorization !== 'Bearer ' + github.token) return route.fulfill({ status: 401, headers, json: {} })
    return github.text === null ? route.fulfill({ status: 404, headers, json: {} }) : route.fulfill({ headers, body: github.text })
  })
  return github
}
const signedIn = (page: Page) => page.addInitScript(() => {
  window.localStorage.setItem('apps:storage', 'drive')
  window.localStorage.setItem('apps:drive-sign-in', JSON.stringify({ token: 'made-up', expiresAt: Date.now() + 3_600_000 }))
})
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS === undefined) return
  if (await page.locator('.cloud-copy').count() > 0) await page.locator('.cloud-copy').scrollIntoViewIfNeeded()
  await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
}

test('a cloud session\'s task comes in from GitHub and is saved to the Drive file, and a refused token is said', async ({ page, context }) => {
  const files = await fakeDrive(context)
  const github = await fakeGithub(context)
  await signedIn(page)
  await page.goto('./planner/#/planner/list/tasks')
  await page.getByLabel('Add a task').fill('Mine')
  await page.getByLabel('Add a task').press('Enter')
  await expect.poll(() => files.get(FILE) ?? '').toContain('Mine')

  // A wrong token is said where it was entered, and on every other page.
  await page.goto('./planner/#/planner/settings')
  const box = page.locator('.cloud-copy')
  await box.getByLabel('Repository for the cloud copy').fill('octo-org/planner-data')
  await box.getByLabel('A GitHub token that can read it').fill('bad-token')
  await box.getByRole('button', { name: 'Save' }).click()
  await expect(box.getByRole('alert')).toContainText('GitHub did not accept the token')
  await shot(page, 'cloud-copy-refused')
  await page.goto('./planner/#/planner/list/tasks')
  await expect(page.locator('p.message')).toContainText('Claude\'s changes from the cloud are not coming in.')
  await shot(page, 'cloud-copy-notice')
  await page.locator('p.message').getByRole('link', { name: 'Open Settings' }).click()

  // The right token, before the cloud session has saved anything.
  await box.getByLabel('A GitHub token that can read it').fill('good-token')
  await box.getByRole('button', { name: 'Save' }).click()
  await expect(box.getByRole('alert')).toContainText('GitHub shows no planner-cloud.json in octo-org/planner-data')

  // The cloud session adds a task to its copy: it shows after Sync, and reaches the Drive file with nothing else changed.
  const cloud = JSON.parse(files.get(FILE) ?? '') as { tasks: { id: string; title: string }[] }
  github.text = JSON.stringify({ ...cloud, tasks: [...cloud.tasks, { ...cloud.tasks[0], id: 'from-the-cloud', title: 'Added in the cloud' }] })
  await page.goto('./planner/#/planner/list/tasks')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Added in the cloud', exact: true })).toBeVisible()
  await expect.poll(() => files.get(FILE) ?? '').toContain('Added in the cloud')
  await expect(page.locator('p.message')).toHaveCount(0)
  await page.goto('./planner/#/planner/settings')
  await expect(box).toContainText('The cloud copy was read, and its changes are merged in.')
  await page.setViewportSize({ width: 390, height: 844 })
  if (process.env.SHOTS !== undefined) await page.waitForTimeout(500)   // the menu slides away
  await shot(page, 'cloud-copy-phone')
})
