import { readFileSync, writeFileSync } from 'node:fs'
import { test, expect, type BrowserContext, type Page } from '@playwright/test'

// Browser tests for #261 (Exercise planner and tracker app). All exercises, plans and numbers are made up.

async function guardNetwork(context: BrowserContext) {
  const external: string[] = []
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (['localhost', '127.0.0.1'].includes(url.hostname) || url.protocol === 'blob:' || url.protocol === 'data:') return route.continue()
    external.push(url.href)
    return route.abort()
  })
  return external
}

let external: string[] = []
test.beforeEach(async ({ context }) => {
  external = await guardNetwork(context)
})
test.afterEach(() => {
  expect(external, 'requests that left localhost').toEqual([])
})

const PHONE = { width: 390, height: 844 }
const COMPUTER = { width: 1280, height: 800 }
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const inDays = (n: number) => iso(new Date(Date.now() + n * 86_400_000))
const todayWeekday = () => ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()]
const TEMPLATE = 'Bodyweight strength, over 50'

const openApp = async (page: Page, view = '') => {
  await page.goto(`./exercise/#/exercise${view === '' ? '' : '/' + view}`)
  await expect(page.getByText('Loading your exercise plans…')).toHaveCount(0)
}
const nav = (page: Page) => page.getByRole('navigation', { name: 'Exercise planner' })
/** Copies the starter template and leaves its plan open. With `inUse` false the plan is taken off the Today page. */
const useTemplate = async (page: Page, inUse = true) => {
  await openApp(page, 'templates')
  await page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: TEMPLATE }) }).getByRole('button', { name: 'Use this template' }).click()
  await expect(page.getByRole('heading', { level: 1, name: TEMPLATE })).toBeVisible()
  if (!inUse) await page.getByLabel('Use this plan on the Today page').uncheck()
}
const logSet = async (page: Page, date: string, measure: string, value: string) => {
  const form = page.locator('form.log-form')
  await form.getByLabel(/^(Date|Check-in date)$/).fill(date)
  await form.getByLabel(measure).fill(value)
  await form.getByRole('button', { name: 'Save sets' }).click()
}

test('the app list links to the Exercise planner', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Exercise planner', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  await expect(page).toHaveTitle('Exercise planner')
})

test('the starter template becomes a plan of seven exercises on Monday, Wednesday and Friday, kept after a reload', async ({ page }) => {
  await useTemplate(page)
  const days = page.locator('ol.plan-week > li.plan-weekday')
  await expect(days.locator('h2')).toHaveText(['Monday', 'Wednesday', 'Friday'])
  for (let i = 0; i < 3; i++) await expect(days.nth(i).locator('ul.plan-items > li')).toHaveCount(7)
  await expect(days.nth(0).locator('.target').first()).toHaveText('2 sets of 10 reps')
  await page.reload()
  await expect(days.locator('h2')).toHaveText(['Monday', 'Wednesday', 'Friday'])
  await expect(nav(page).getByRole('link', { name: /Exercises/ }).locator('.count')).toHaveText('7')
})

test('an exercise planned for today is logged from the Today page and kept after a reload', async ({ page }) => {
  await useTemplate(page, false)
  await openApp(page, 'plans')
  await page.getByLabel('New plan').fill('Every day')
  await page.getByRole('button', { name: 'Make plan' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Every day' })).toBeVisible()
  await page.getByLabel('Day', { exact: true }).selectOption(todayWeekday())
  await page.getByLabel('Exercise', { exact: true }).selectOption({ label: 'Chair squat' })
  await page.getByLabel('Target reps').fill('10')
  await page.getByRole('button', { name: 'Add to plan' }).click()
  await expect(page.locator('ul.plan-items .name')).toHaveText(['Chair squat'])
  await nav(page).getByRole('link', { name: 'Today' }).click()
  await expect(page.locator('ul.today-items .today-name')).toHaveText(['Chair squat'])
  await expect(page.locator('ul.today-items .today-target')).toHaveText(['2 sets of 10 reps'])
  await page.getByRole('button', { name: 'Log Chair squat' }).click()
  await expect(page.locator('form.log-form fieldset.log-set')).toHaveCount(2)
  await page.getByRole('button', { name: 'Save sets' }).click()
  await expect(page.locator('.today-done')).toHaveText('Done: 2 sets, best 10 reps')
  await page.reload()
  await expect(page.locator('.today-done')).toHaveText('Done: 2 sets, best 10 reps')
})

test('sets logged on two days show as a trend line with the same facts in words', async ({ page }) => {
  await useTemplate(page)
  await openApp(page, 'library/chair-squat')
  await expect(page.locator('p.trend-summary')).toHaveText('Nothing logged yet.')
  await logSet(page, inDays(-2), 'Reps', '8')
  await expect(page.locator('svg.trend circle.trend-dot')).toHaveCount(1)
  await logSet(page, inDays(0), 'Reps', '12')
  await expect(page.locator('svg.trend polyline.trend-line')).toHaveCount(1)
  await expect(page.locator('svg.trend circle.trend-dot')).toHaveCount(2)
  await expect(page.locator('p.trend-summary')).toHaveText(/^From 8 reps on .+ to 12 reps on .+\. Best: 12 reps\.$/)
  await expect(page.locator('ul.log-list .log-sets')).toHaveText(['12 reps', '8 reps'])
  await nav(page).getByRole('link', { name: 'Progress' }).click()
  await expect(page.locator('ul.progress-list h2')).toHaveText(['Chair squat'])
  await expect(page.getByRole('img', { name: 'Best set each day for Chair squat' })).toBeVisible()
})

test('a type and an exercise of your own can be made and logged', async ({ page }) => {
  await openApp(page, 'types')
  await page.getByLabel('Type name').fill('Balance')
  await page.getByLabel('Seconds').check()
  await page.getByRole('button', { name: 'Add type' }).click()
  await expect(page.locator('ul.type-list .name')).toHaveText(['Balance'])
  await nav(page).getByRole('link', { name: /Exercises/ }).click()
  await expect(page.getByRole('button', { name: 'Add exercise' })).toBeVisible()
  await page.getByLabel('Name').fill('One-leg stand')
  await page.getByLabel('Type').selectOption({ label: 'Balance' })
  await page.getByLabel('How to do it').fill('Hold the back of a chair.\nLift one foot a little.')
  await page.getByRole('button', { name: 'Add exercise' }).click()
  await expect(page.locator('ul.exercise-list .name')).toHaveText(['One-leg stand'])
  await expect(page.locator('ul.exercise-list .count')).toHaveText(['Balance'])
  await page.locator('ul.exercise-list a').first().click()
  await expect(page.locator('section.exercise-page > p').filter({ hasText: 'Lift one foot a little.' })).toBeVisible()
  await logSet(page, inDays(0), 'Seconds', '30')
  await expect(page.locator('ul.log-list .log-sets')).toHaveText(['30 s'])
  await openApp(page, 'types')
  await expect(page.getByRole('button', { name: 'Delete Balance' })).toHaveCount(0)
  await expect(page.locator('ul.type-list .hint')).toHaveText(['Used by 1 exercise'])
})

test('Gemini (mocked) drafts a plan from your exercises, and nothing is saved until you say so', async ({ page }) => {
  const asked: string[] = []
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    asked.push(route.request().postData() ?? '')
    const text = JSON.stringify({ name: 'Short week', items: [
      { day: 'tue', exercise: 'chair-squat', sets: 2, target: { reps: 8 } },
      { day: 'thu', exercise: 'wall-push-up', sets: 1, target: { reps: 6 } },
      { day: 'sat', exercise: 'skipping', sets: 3 },
    ] })
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) })
  })
  await useTemplate(page)
  await openApp(page, 'plans')
  await page.locator('details.draft-plan > summary').click()
  await expect(page.getByText(/^To draft a plan with Gemini, add your own Gemini key in Settings\./)).toBeVisible()
  await openApp(page, 'settings')
  await page.getByLabel('Your Gemini key').fill('made-up-test-key')
  await page.getByRole('button', { name: 'Save key' }).click()
  await openApp(page, 'plans')
  await page.locator('details.draft-plan > summary').click()
  await page.getByLabel('What would you like?').fill('Two short sessions, nothing on the floor')
  await page.getByRole('button', { name: 'Ask Gemini' }).click()
  await expect(page.locator('ul.draft-items > li')).toHaveText(['Tuesday: Chair squat: 2 sets of 8 reps', 'Thursday: Wall push-up: 1 set of 6 reps'])
  await expect(page.getByText('1 suggestion was left out because it did not fit your exercises.')).toBeVisible()
  await expect(page.locator('ul.plan-list .name')).toHaveText([TEMPLATE])
  await page.getByRole('button', { name: 'Save as a new plan' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Short week' })).toBeVisible()
  await expect(page.locator('ol.plan-week h2')).toHaveText(['Tuesday', 'Thursday'])
  expect(asked).toHaveLength(1)
  expect(asked[0]).toContain('nothing on the floor')
  expect(asked[0]).toContain('chair-squat: Chair squat (reps)')
})

test('a backup can be downloaded and restored into an empty app, bringing every exercise back', async ({ page }) => {
  await useTemplate(page)
  await nav(page).getByRole('link', { name: 'Import and export' }).click()
  const [backup] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download backup' }).click()])
  expect(backup.suggestedFilename()).toBe(`exercise-backup-${iso(new Date())}.json`)
  const path = await backup.path()
  expect(JSON.parse(readFileSync(path, 'utf8')).exercises).toHaveLength(7)
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
  await openApp(page, 'library')
  await expect(page.getByText('No exercises yet. Add one below, or start from a template.')).toBeVisible()
  await openApp(page, 'transfer')
  await page.getByLabel('Choose a backup file').setInputFiles(path)
  await page.getByRole('button', { name: 'Restore backup' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Backup restored' })).toHaveText('Backup restored: 7 exercises.')
  await expect(page.getByRole('heading', { level: 1, name: 'Import and export' })).toBeVisible()
  await openApp(page, 'plans')
  await expect(page.locator('ul.plan-list .name')).toHaveText([TEMPLATE])
})

test('when the saved plans cannot be read, restoring a backup replaces them and they stay after a reload', async ({ page }, testInfo) => {
  await openApp(page)
  await page.evaluate(() => window.localStorage.setItem('apps:exercise.json', 'not an exercise file'))
  await page.reload()
  await expect(page.getByText('Your saved exercise plans could not be read. Restore a backup from Import and export.')).toBeVisible()
  const stamp = new Date().toISOString()
  const backup = {
    version: 1,
    types: [{ id: 'counted', name: 'Counted', measures: ['reps'], updatedAt: stamp }],
    exercises: [{ id: 'lunge', name: 'Supported lunge', typeId: 'counted', howTo: '', updatedAt: stamp }],
    plans: [],
    logs: [],
  }
  const file = testInfo.outputPath('exercise-backup.json')
  writeFileSync(file, JSON.stringify(backup))
  await nav(page).getByRole('link', { name: 'Import and export' }).click()
  await page.getByLabel('Choose a backup file').setInputFiles(file)
  await page.getByRole('button', { name: 'Restore backup' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Backup restored' })).toHaveText('Backup restored: 1 exercise.')
  await expect(page.locator('.save-state')).toHaveText('Saved')
  await openApp(page, 'library')
  await page.reload()
  await expect(page.getByText('Loading your exercise plans…')).toHaveCount(0)
  await expect(page.locator('ul.exercise-list')).toContainText('Supported lunge')
  expect(await page.evaluate(() => window.localStorage.getItem('apps:exercise.unreadable.json'))).toBe('not an exercise file')
})

test('the guide opens from the menu and starts with the doctor check; how-it-works opens too', async ({ page }) => {
  await page.setViewportSize(COMPUTER)
  await openApp(page)
  await nav(page).getByRole('link', { name: 'Guide' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Exercise planner user guide' })).toBeVisible()
  await expect(page.getByText(/^Check with your doctor before starting a new exercise routine/)).toBeVisible()
  await expect(page.getByText(/It gives no medical advice/)).toBeVisible()
  await nav(page).getByRole('link', { name: 'How it works' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'How Exercise planner works' })).toBeVisible()
})

test('on a phone the menu is hidden and every page fits the screen', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await useTemplate(page)
  const planUrl = page.url()
  await openApp(page)
  await expect(nav(page)).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeInViewport()
  await expect(page.locator('.topbar .brand')).toHaveText('Exercise planner')
  for (const view of ['', 'plans', 'library', 'library/chair-squat', 'progress', 'templates', 'types']) {
    await openApp(page, view)
    const width = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(width, `no sideways scrolling on ${view || 'today'}`).toBeLessThanOrEqual(PHONE.width)
  }
  await page.goto(planUrl)
  await expect(page.getByRole('heading', { level: 1, name: TEMPLATE })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth), 'no sideways scrolling on a plan').toBeLessThanOrEqual(PHONE.width)
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(nav(page)).toBeVisible()
  await nav(page).getByRole('link', { name: 'Progress' }).click()
  await expect(nav(page)).toBeHidden()
})

test('the Exercise planner passes the accessibility scan in light and dark, on a computer and a phone', async ({ page }) => {
  test.setTimeout(180_000) // many scans in two colour schemes
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const check = async (where: string) => {
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${where}: ${v.id} (${v.nodes.length}) ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([])
  }
  await page.setViewportSize(COMPUTER)
  await useTemplate(page)
  const planUrl = page.url()
  await openApp(page, 'library/chair-squat')
  await logSet(page, inDays(-1), 'Reps', '8')
  await logSet(page, inDays(0), 'Reps', '10')
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await page.setViewportSize(COMPUTER)
    for (const view of ['', 'plans', 'library', 'progress', 'templates', 'types', 'transfer', 'settings', 'guide', 'how-it-works']) {
      await openApp(page, view)
      await check(`${scheme} ${view || 'today'}`)
    }
    await page.goto(planUrl)
    await page.getByText('Plan options', { exact: true }).click()
    await page.locator('details.draft-plan > summary').click()
    await check(`${scheme} plan page with its options open`)
    await openApp(page, 'library/chair-squat')
    await page.getByText('Change this exercise', { exact: true }).click()
    await check(`${scheme} exercise page with its change box open`)
    await page.setViewportSize(PHONE)
    await openApp(page)
    await check(`${scheme} phone`)
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(nav(page)).toBeVisible()
    await check(`${scheme} phone with the menu open`)
    await page.getByRole('button', { name: 'Close menu' }).click()
  }
})

test('the ready-made plan for a sore knee says who it is for and what to check, and adds with one button', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openApp(page, 'templates')
  await expect(page.locator('.template-list > li')).toHaveCount(5)
  const knee = page.locator('.template-list > li').filter({ has: page.getByRole('heading', { name: 'Training around a sore knee' }) })
  await expect(knee.locator('.template-who')).toContainText('cannot train normally')
  await expect(knee.locator('.caution')).toContainText('doctor or physiotherapist')
  await page.screenshot({ path: 'test-results/exercise-templates-phone.png', fullPage: true })
  await knee.getByRole('button', { name: 'Use this template' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Training around a sore knee' })).toBeVisible()
  await expect(page.getByText('1 set of 5 min').first()).toBeVisible()
  await expect(page.getByRole('link', { name: /Exercises for the knees, Arthritis UK/ }).first()).toBeVisible()
  await page.screenshot({ path: 'test-results/exercise-knee-plan-phone.png', fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('on a phone, a rest is started from the log form, stays in view after the sets are saved, and is stopped early', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await useTemplate(page)
  await openApp(page)
  await page.clock.install({ time: new Date('2027-01-06T09:00:00') })
  await page.reload()
  await page.getByRole('button', { name: /^Log / }).first().click()
  const form = page.locator('form.log-form')
  await form.getByLabel('Rest between sets').selectOption('90')
  await form.getByRole('button', { name: 'Start rest' }).click()
  const bar = page.locator('.rest-bar')
  await page.clock.runFor(10_000)
  await expect(bar).toContainText('Rest: 1:20')
  await expect(bar).toBeInViewport({ ratio: 1 })
  await page.screenshot({ path: 'test-results/exercise-rest.png' })
  await form.locator('.log-set input').first().fill('10')
  await form.getByRole('button', { name: 'Save sets' }).click()
  await expect(form).toHaveCount(0)
  await expect(bar).toBeInViewport({ ratio: 1 })
  await page.clock.runFor(81_000)
  await expect(bar).toContainText('Rest over')
  await page.screenshot({ path: 'test-results/exercise-rest-over.png' })
  await bar.getByRole('button', { name: 'Dismiss' }).click()
  await page.getByRole('button', { name: /^Log / }).nth(1).click()
  await expect(form.getByLabel('Rest between sets'), 'the length is remembered').toHaveValue('90')
  await form.getByRole('button', { name: 'Start rest' }).click()
  await bar.getByRole('button', { name: 'Stop' }).click()
  await expect(bar).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
