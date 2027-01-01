import { test, expect, type Page } from '@playwright/test'

// "Apps: give each app its own address so each installs on its own".
const APPS = { planner: 'Planner', builder: 'App Builder', trip: 'Trip planner', menu: 'Menu planner', exercise: 'Exercise planner', retirement: 'Retirement planner' }
const at = (page: Page) => { const url = new URL(page.url()); return url.pathname + url.hash }

test('each app has its own address, name and install file, and the app list is not offered as an app', async ({ page, request }) => {
  await page.goto('./')
  const list = await (await request.get('./manifest.webmanifest')).json() as { display: string }
  expect(list.display).toBe('browser')
  for (const [app, name] of Object.entries(APPS)) {
    await page.goto(`./${app}/`)
    await expect(page).toHaveTitle(name)
    await expect(page.locator('#root h1').first()).toBeVisible()
    expect(at(page)).toContain(`/${app}/#/${app}`)
    const href = await page.locator('link[rel="manifest"]').getAttribute('href')
    const file = new URL(href ?? '', page.url())
    const manifest = await (await request.get(file.href)).json() as { name: string; scope: string; start_url: string; icons: { src: string }[] }
    expect(manifest.name).toBe(name)
    expect(new URL(manifest.scope, file).pathname).toBe(`/${app}/`)
    expect(new URL(manifest.start_url, file).pathname).toBe(`/${app}/`)
    for (const icon of manifest.icons) expect((await request.get(new URL(icon.src, file).href)).headers()['content-type']).toBe('image/png')
  }
})

test('Install is in sight without scrolling: on each app\'s card, and at the top of each app until it is installed', async ({ page }) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 667 })
    for (const [app, name] of Object.entries(APPS)) {
      await page.goto('./')
      await page.getByRole('link', { name: 'Install ' + name, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Install ' + name })).toBeVisible()
      expect(at(page)).toBe(`/${app}/#/install`)
      await page.getByRole('link', { name: 'Back to ' + name }).click()
      // On a phone, Planner and App Builder have a search button in that place: their cards have Install.
      const roomy = width > 375 || !['planner', 'builder'].includes(app)
      if (roomy) await expect(page.getByRole('link', { name: 'Install this app' })).toBeInViewport()
      else await expect(page.getByRole('link', { name: 'Install this app' })).toBeHidden()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${app}-${width}.png` })
    }
  }
  await page.goto('./menu/#/install')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/install.png` })
  await page.goto('./')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/list.png`, fullPage: true })
  // The installed app's window cannot be stood in for here, so the rule that hides the link there is read instead.
  await page.goto('./menu/')
  const hides = await page.evaluate(() => [...document.styleSheets].flatMap((sheet) => {
    const all = (rules: CSSRuleList): CSSRule[] => [...rules].flatMap((r) => [r, ...('cssRules' in r ? all(r.cssRules as CSSRuleList) : [])])
    return all(sheet.cssRules)
  }).some((r) => r instanceof CSSMediaRule && /display-mode: ?standalone/.test(r.conditionText) && /display: ?none/.test(r.cssText)))
  expect(hides).toBe(true)
})

test('links from before still open the same page, and Back returns to the app before', async ({ page }) => {
  await page.goto('./#/menu/meals')
  await expect(page.getByLabel('New meal')).toBeVisible()
  expect(at(page)).toBe('/menu/#/menu/meals')
  await page.goto('./#/budget/scenarios')
  await expect.poll(() => at(page)).toBe('/retirement/#/retirement/scenarios')
  await page.goto('./menu/#/menu/meals')
  await page.getByRole('link', { name: 'All apps' }).first().click()
  await expect.poll(() => at(page)).toBe('/#/')
  await page.getByRole('link', { name: 'Trip planner', exact: true }).click()
  await expect.poll(() => at(page)).toContain('/trip/#/trip')
  await page.goBack()
  await expect.poll(() => at(page)).toBe('/#/')
  await page.goBack()
  await expect(page.getByLabel('New meal')).toBeVisible()
  expect(at(page)).toBe('/menu/#/menu/meals')
})

test('a change made just before going to another app is kept, and shows there', async ({ page }) => {
  await page.goto('./planner/#/planner/list/tasks')
  await page.getByLabel('Add a task').fill('Added last')
  await page.getByLabel('Add a task').press('Enter')
  await page.evaluate(() => { window.location.hash = '#/builder/list/tasks' })
  await expect.poll(() => at(page)).toBe('/builder/#/builder/list/tasks')
  await expect(page.getByRole('button', { name: 'Added last', exact: true })).toBeVisible()
})

test('notes half typed in a task are kept when a link or Back goes to another app', async ({ page }) => {
  await page.goto('./planner/#/planner/list/tasks')
  await page.getByLabel('Add a task').fill('Has notes')
  await page.getByLabel('Add a task').press('Enter')
  const saved = () => page.evaluate(() => window.localStorage.getItem('apps:planner.json') ?? '')
  const type = async (text: string) => {
    await page.getByRole('button', { name: 'Has notes', exact: true }).click()
    await page.getByRole('textbox', { name: 'Notes' }).fill(text)
  }
  await type('Typed before a link')
  await page.evaluate(() => { window.location.hash = '#/trip' })
  await expect.poll(() => at(page)).toContain('/trip/')
  expect(await saved()).toContain('Typed before a link')
  await page.goto('./planner/#/planner/list/tasks')
  await type('Typed before Back')
  await page.evaluate(() => { window.history.go(-2) })
  await expect.poll(() => at(page)).toContain('/trip/')
  expect(await saved()).toContain('Typed before Back')
})

test('signing in to Google Drive returns to the page it left, through the address Google knows', async ({ page, context }) => {
  await context.route(/googleapis\.com/, (route) => route.fulfill({ json: { files: [], user: { emailAddress: 'me@example.com' } } }))
  let sent = ''
  await context.route(/accounts\.google\.com/, (route) => {
    const url = new URL(route.request().url())
    sent = url.searchParams.get('redirect_uri') ?? ''
    return route.fulfill({ status: 302, headers: { location: sent + '#access_token=made-up&token_type=Bearer&expires_in=3599&state=' + encodeURIComponent(url.searchParams.get('state') ?? '') } })
  })
  await page.goto('./menu/#/menu/settings')
  await page.getByRole('button', { name: 'Use Google Drive' }).click()
  // Shown only once the page is back: reading the page while it is still changing fails.
  await expect(page.locator('.store-choice.chosen')).toContainText('Google Drive')
  expect(at(page)).toBe('/menu/#/menu/settings')
  expect(await page.evaluate(() => window.localStorage.getItem('apps:storage'))).toBe('drive')
  expect(new URL(sent).pathname).toBe('/')
})

test('each app opens with no internet, also one not opened before', async ({ page, context }) => {
  await page.goto('./menu/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  expect(await page.evaluate(async () => new URL((await navigator.serviceWorker.getRegistration())?.scope ?? '').pathname)).toBe('/')
  await context.setOffline(true)
  for (const app of ['trip', 'menu']) {
    const later = await context.newPage()
    await later.goto(`./${app}/`)
    await expect(later.locator('#root h1').first()).toBeVisible()
    await later.goto('./#/exercise')
    await expect.poll(() => at(later)).toContain('/exercise/#/exercise')
    await later.close()
  }
})
