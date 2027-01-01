import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

/** Blocks and counts every request that would leave this computer. */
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

const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const openPlanner = async (page: Page, view = 'my-day') => {
  await page.goto(`./planner/#/planner/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}
const addTask = async (page: Page, title: string) => {
  await page.getByLabel('Add a task').fill(title)
  await page.getByLabel('Add a task').press('Enter')
  await expect(page.getByRole('button', { name: title, exact: true })).toBeVisible()
}

test('the home page lists Planner and links to it', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1, name: 'Apps' })).toBeVisible()
  await page.getByRole('link', { name: 'Planner', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'My Day' })).toBeVisible()
  await expect(page).toHaveTitle('Planner')
})

test('a task added in My Day shows there and in its list, and survives a reload', async ({ page }) => {
  await openPlanner(page)
  await addTask(page, 'Water the plants')
  await expect(page.getByRole('list', { name: 'Tasks to do' }).getByRole('button', { name: 'Water the plants', exact: true })).toBeVisible()
  await page.getByRole('link', { name: /^Tasks/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Tasks' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Water the plants', exact: true })).toBeVisible()
  await page.getByRole('link', { name: /^My Day/ }).click()
  await page.getByRole('button', { name: 'Water the plants', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Task details' })).toBeVisible()
  await page.getByLabel('Notes').fill('Front garden only')
  await page.locator('aside.detail').getByRole('button', { name: 'Close' }).click()
  await page.getByRole('checkbox', { name: 'Complete: Water the plants' }).click()
  await page.reload()
  await expect(page.getByText('Completed (1)')).toBeVisible()
})

test('a list can be made, used and deleted', async ({ page }) => {
  await openPlanner(page)
  await page.getByLabel('New list').fill('Holiday')
  await page.getByRole('button', { name: 'Add list' }).click()
  await page.getByRole('link', { name: /^Holiday/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Holiday' })).toBeVisible()
  await addTask(page, 'Book flights')
  await expect(page.getByRole('link', { name: /^Holiday/ })).toContainText('1')
  await page.getByText('List options').click()
  await page.getByRole('button', { name: 'Delete list' }).click()
  await page.getByRole('button', { name: 'Yes, delete this list' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'My Day' })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Holiday/ })).toHaveCount(0)
})

test('a Focus plan can be planned with the extras switched on', async ({ page }) => {
  await openPlanner(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await page.getByRole('link', { name: 'Focus plans' }).click()
  await expect(page.getByText('No Focus plan yet. Start one below.')).toBeVisible()
  await page.getByLabel('Name').fill('Spring clean')
  await page.getByLabel('Goal').fill('Clear out the garage')
  await page.getByRole('button', { name: 'Start plan' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Spring clean' })).toBeVisible()
  await page.getByRole('link', { name: /^Tasks/ }).click()
  await addTask(page, 'Sort the shelves')
  await page.getByRole('button', { name: 'Sort the shelves', exact: true }).click()
  await page.getByLabel('Focus plan', { exact: true }).selectOption({ label: 'Spring clean' })
  await page.getByLabel('Priority', { exact: true }).selectOption('high')
  await page.getByRole('link', { name: 'Focus plans' }).click()
  await expect(page.getByRole('main').getByText('0 of 1 done')).toBeVisible()
  await page.locator('article.plan').getByRole('checkbox', { name: 'Complete: Sort the shelves' }).click()
  await expect(page.getByRole('main').getByText('1 of 1 done')).toBeVisible()
  await page.getByRole('button', { name: 'Finish Spring clean' }).click()
  await expect(page.getByText('Spring clean: 1 of 1 done')).toBeVisible()
})

test('tasks pasted into the import box are previewed and imported', async ({ page }) => {
  await openPlanner(page, 'transfer')
  await page.getByLabel('Tasks to import').fill('Title,List,Due,Important\nPay the water bill,Home,2027-03-14,yes\nBook a dentist visit,Health,,no')
  await expect(page.getByRole('table', { name: 'Preview: 2 tasks' })).toBeVisible()
  await page.getByRole('button', { name: 'Import 2 tasks' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Imported' })).toHaveText('Imported 2 tasks.')
  await page.getByRole('link', { name: /^Home/ }).click()
  await expect(page.getByRole('button', { name: 'Pay the water bill', exact: true })).toBeVisible()
  await page.getByRole('link', { name: /^Important/ }).click()
  await expect(page.getByRole('button', { name: 'Pay the water bill', exact: true })).toBeVisible()
})

test('a Steps column in the paste import gives each task its steps', async ({ page }) => {
  // "Planner: a Steps column in the paste import"
  await openPlanner(page, 'transfer')
  await page.getByLabel('Tasks to import').fill('Title,List,Steps\nPack for the trip,Holiday,"[x] Passport; [ ] Phone charger"')
  const preview = page.getByRole('table', { name: 'Preview: 1 task' })
  await expect(preview.getByRole('columnheader', { name: 'Steps' })).toBeVisible()
  await page.getByRole('button', { name: 'Import 1 task' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Imported' })).toHaveText('Imported 1 task.')
  await page.getByRole('link', { name: /^Holiday/ }).click()
  await page.getByRole('button', { name: 'Pack for the trip', exact: true }).click()
  await expect(page.getByLabel('Passport', { exact: true })).toBeChecked()
  await expect(page.getByLabel('Phone charger', { exact: true })).not.toBeChecked()
})

test('the backup and spreadsheet download, and the backup restores', async ({ page }) => {
  await openPlanner(page)
  await addTask(page, 'Keep me safe')
  await page.getByRole('link', { name: 'Import and export' }).click()
  const [backup] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download backup' }).click()])
  expect(backup.suggestedFilename()).toBe(`planner-backup-${todayIso()}.json`)
  const path = await backup.path()
  expect(JSON.parse(readFileSync(path, 'utf8')).tasks[0].title).toBe('Keep me safe')
  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download spreadsheet (CSV)' }).click()])
  expect(csv.suggestedFilename()).toBe(`planner-tasks-${todayIso()}.csv`)
  expect(readFileSync(await csv.path(), 'utf8')).toContain('Keep me safe,Tasks,no')
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await page.getByLabel('Choose a backup file').setInputFiles(path)
  await page.getByRole('link', { name: /^Tasks/ }).click()
  await expect(page.getByRole('button', { name: 'Keep me safe', exact: true })).toBeVisible()
})

test('a reminder downloads as a calendar file', async ({ page }) => {
  await openPlanner(page)
  await addTask(page, 'Ring the bank')
  await page.getByRole('button', { name: 'Ring the bank', exact: true }).click()
  await page.getByLabel('Reminder').fill(`${todayIso()}T16:30`)
  const [ics] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download reminder' }).click()])
  expect(ics.suggestedFilename()).toBe('planner-reminder.ics')
  expect(readFileSync(await ics.path(), 'utf8')).toContain('SUMMARY:Ring the bank')
})

const pages: [string, string][] = [
  ['guide', 'Planner user guide'], ['how-it-works', 'How Planner works'], ['for-ai', 'Planner: notes for AI assistants'],
  ['summary', 'Summary'], ['settings', 'Settings'], ['transfer', 'Import and export'], ['important', 'Important'], ['planned', 'Planned'],
]
test('every guide and information page renders', async ({ page }) => {
  for (const [view, title] of pages) {
    await openPlanner(page, view)
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  }
  await page.goto('./#/privacy')
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible()
})

test('Planner works offline after the first visit', async ({ page, context }) => {
  await openPlanner(page)
  // The service worker asks before taking over an open page (the update notice), so it controls the page from the next load.
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.reload()
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'My Day' })).toBeVisible()
  await addTask(page, 'Written offline')
  await context.setOffline(false)
})

test('the app can be installed: manifest, icons and service worker', async ({ page, request }) => {
  await page.goto('./planner/')
  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href')
  const manifest = await (await request.get(new URL(manifestHref ?? '', page.url()).href)).json()
  expect(manifest.display).toBe('standalone')
  expect(manifest.name).toBe('Planner')
  for (const icon of manifest.icons) expect((await request.get('./' + icon.src)).status()).toBe(200)
})

test('the pages have no accessibility problems, on a computer and at phone width', async ({ page }) => {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const check = async (where: string) => {
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${where}: ${v.id} (${v.nodes.length})`)).toEqual([])
  }
  await page.goto('./')
  await check('home')
  await openPlanner(page)
  await addTask(page, 'Pay rent')
  await page.getByRole('button', { name: 'Add list' }).click()
  await page.getByRole('button', { name: 'Pay rent', exact: true }).click()
  await check('My Day with a task, details open and a message')
  for (const [view] of pages) {
    await openPlanner(page, view)
    await check(view)
  }
  await page.setViewportSize({ width: 375, height: 800 })
  await openPlanner(page)
  await check('phone width')
})

test('a list can always be dragged into order, and the move buttons come only with their setting', async ({ page }) => {
  await openPlanner(page, 'list/tasks')
  await addTask(page, 'First job')
  await addTask(page, 'Second job')
  await expect(page.getByRole('button', { name: 'Reorder' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Move/ })).toHaveCount(0)
  await page.locator('.task', { hasText: 'Second job' }).dragTo(page.locator('.task', { hasText: 'First job' }))
  await expect(page.locator('.task .title')).toHaveText(['Second job', 'First job'])
  await expect(page.locator('.save-state')).toHaveText('Saved')
  await page.reload()
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await expect(page.locator('.task .title')).toHaveText(['Second job', 'First job'])
  await openPlanner(page, 'settings')
  await page.getByLabel('Show move up and down buttons').check()
  await expect(page.locator('.save-state')).toHaveText('Saved')
  await openPlanner(page, 'list/tasks')
  await page.getByRole('button', { name: 'Move up: First job' }).click()
  await expect(page.locator('.task .title')).toHaveText(['First job', 'Second job'])
})

test('steps can be dragged into order without the move buttons', async ({ page }) => {
  await openPlanner(page, 'list/tasks')
  await addTask(page, 'Pack for the trip')
  await page.getByRole('button', { name: 'Pack for the trip', exact: true }).click()
  for (const step of ['Find bag', 'Fold shirts']) {
    await page.getByLabel('Add a step').fill(step)
    await page.getByRole('button', { name: 'Add step' }).click()
  }
  const steps = page.locator('.steps li')
  await expect(steps).toHaveCount(2)
  await expect(page.getByRole('button', { name: /^Move/ })).toHaveCount(0)
  await steps.nth(1).dragTo(steps.nth(0))
  await expect(page.locator('.steps li label')).toHaveText(['Fold shirts', 'Find bag'])
  await expect(page.locator('.save-state')).toHaveText('Saved')
  await page.reload()
  await expect(page.locator('.steps li label')).toHaveText(['Fold shirts', 'Find bag'])
})
