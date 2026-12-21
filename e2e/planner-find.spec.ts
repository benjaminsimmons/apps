import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

// Finding, sorting and changing tasks: list sort, the Planned choices, selecting several, the My Day picker, and Cancel changes.
const open = async (page: Page, view: string) => {
  await page.goto(`./#/planner/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}
const day = (offset: number) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const addTask = async (page: Page, title: string, due?: string) => {
  await page.getByLabel('Add a task').fill(title)
  await page.getByLabel('Add a task').press('Enter')
  await expect(page.getByRole('button', { name: title, exact: true })).toBeVisible()
  if (due === undefined) return
  await page.getByRole('button', { name: title, exact: true }).click()
  await page.getByLabel('Due date', { exact: true }).fill(due)
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('aside.detail')).toHaveCount(0)
}
const addList = async (page: Page, name: string) => {
  await page.getByLabel('New list').fill(name)
  await page.getByRole('button', { name: 'Add list' }).click()
  await expect(page.locator('nav.sidebar').getByRole('link', { name: new RegExp('^' + name) })).toBeVisible()
}
const titles = (page: Page) => page.locator('.task:not(.done) .title')
const extrasOn = async (page: Page) => {
  await open(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
}

test('a list sorted by due date stays sorted after a reload, and My order brings the dragged order back', async ({ page }) => {
  await open(page, 'list/tasks')
  await addTask(page, 'Later job', day(9))
  await addTask(page, 'Sooner job', day(2))
  await addTask(page, 'Undated job')
  await page.locator('.task', { hasText: 'Undated job' }).dragTo(page.locator('.task', { hasText: 'Later job' }))
  await expect(titles(page)).toHaveText(['Undated job', 'Later job', 'Sooner job'])
  await page.getByText('List options').click()
  await page.getByLabel('Sort by').selectOption('Due date')
  await expect(titles(page)).toHaveText(['Sooner job', 'Later job', 'Undated job'])
  await page.reload()
  await expect(titles(page)).toHaveText(['Sooner job', 'Later job', 'Undated job'])
  await page.getByText('List options').click()
  await page.getByLabel('Sort by').selectOption('My order')
  await expect(titles(page)).toHaveText(['Undated job', 'Later job', 'Sooner job'])
})

test('a list sorts by a custom number field with no-value tasks last, reversed, and keeps it after a reload', async ({ page }) => {
  await open(page, 'settings')
  await page.getByLabel('New field').fill('Cost')
  await page.getByLabel('Type', { exact: true }).selectOption({ label: 'Number' })
  await page.getByRole('button', { name: 'Add field' }).click()
  await expect(page.getByLabel('Field name: Cost', { exact: true })).toBeVisible()
  await open(page, 'list/tasks')
  for (const [title, cost] of [['Cheap job', '5'], ['No price job', ''], ['Dear job', '50']]) {
    await addTask(page, title)
    if (cost === '') continue
    await page.getByRole('button', { name: title, exact: true }).click()
    await page.getByRole('dialog').getByLabel('Cost').fill(cost)
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(page.locator('aside.detail')).toHaveCount(0)
  }
  await page.getByText('List options').click()
  await page.getByLabel('Sort by').selectOption('Cost')
  await expect(titles(page)).toHaveText(['Cheap job', 'Dear job', 'No price job'])
  await page.getByLabel('Reverse order').check()
  await expect(titles(page)).toHaveText(['Dear job', 'Cheap job', 'No price job'])
  await page.reload()
  await expect(titles(page)).toHaveText(['Dear job', 'Cheap job', 'No price job'])
  await page.getByText('List options').click()
  await expect(page.getByLabel('Reverse order')).toBeChecked()
})

test('the Planned page filters to Overdue and groups by list', async ({ page }) => {
  await open(page, 'list/tasks')
  await addTask(page, 'Late job', day(-3))
  await addTask(page, 'Next job', day(1))
  await addList(page, 'Garden')
  await page.locator('nav.sidebar').getByRole('link', { name: /^Garden/ }).click()
  await addTask(page, 'Mow', day(-1))
  await open(page, 'planned')
  await expect(titles(page)).toHaveText(['Late job', 'Mow', 'Next job'])
  await page.getByLabel('Show').selectOption('overdue')
  await expect(titles(page)).toHaveText(['Late job', 'Mow'])
  await page.getByLabel('Group by').selectOption('List')
  await expect(page.locator('.task-group h2')).toHaveText(['Tasks', 'Garden'])
  await page.reload()
  await expect(page.locator('.task-group h2')).toHaveText(['Tasks', 'Garden'])
})

test('two tasks selected together are moved to another list, and two more are deleted after the question', async ({ page }) => {
  await open(page, 'list/tasks')
  for (const t of ['One', 'Two', 'Three', 'Four', 'Five']) await addTask(page, t)
  await addList(page, 'Garden')
  const select = async (names: string[]) => {
    await page.getByText('List options').click()
    await page.getByRole('button', { name: 'Select tasks' }).click()
    for (const n of names) await page.getByRole('checkbox', { name: n, exact: true }).check()
  }
  await select(['One', 'Three'])
  await page.getByLabel('Move to').selectOption('Garden')
  await page.getByRole('button', { name: 'Move', exact: true }).click()
  await expect(titles(page)).toHaveText(['Two', 'Four', 'Five'])
  await select(['Two', 'Five'])
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByText('Delete 2 tasks? This cannot be undone.')).toBeVisible()
  await page.getByRole('button', { name: 'Yes, delete 2 tasks' }).click()
  await expect(titles(page)).toHaveText(['Four'])
  await page.locator('nav.sidebar').getByRole('link', { name: /^Garden/ }).click()
  await expect(titles(page)).toHaveText(['One', 'Three'])
})

test('select mode keeps the list filter: Select all and Add to My Day change only the undated tasks', async ({ page }) => {
  await open(page, 'list/tasks')
  await addTask(page, 'Dated job', day(5))
  await addTask(page, 'Loose job')
  await addTask(page, 'Other loose job')
  await page.getByLabel('Filter: Due date').selectOption('No due date')
  await page.getByText('List options').click()
  await page.getByRole('button', { name: 'Select tasks' }).click()
  await expect(page.getByLabel('Filter: Due date')).toHaveValue('none')
  await page.getByRole('button', { name: 'Select all' }).click()
  await expect(page.getByText('2 tasks selected')).toBeVisible()
  await page.getByRole('button', { name: 'Add to My Day' }).click()
  await open(page, 'my-day')
  await expect(titles(page)).toHaveText(['Loose job', 'Other loose job'])
})

test('Advanced search results can be selected and completed together', async ({ page }) => {
  await open(page, 'list/tasks')
  for (const t of ['Pay gas bill', 'Pay water bill', 'Walk dog']) await addTask(page, t)
  await open(page, 'advanced-search')
  await page.getByRole('button', { name: 'Add condition' }).click()
  await page.getByLabel('Title contains').fill('bill')
  await page.getByRole('button', { name: 'Select', exact: true }).click()
  await page.getByRole('button', { name: 'Select all' }).click()
  await page.getByRole('button', { name: 'Complete' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Advanced search' })).toBeVisible()
  await open(page, 'list/tasks')
  await expect(titles(page)).toHaveText(['Walk dog'])
})

test('a task found by search is added to My Day', async ({ page }) => {
  await open(page, 'list/tasks')
  await addTask(page, 'Ring the bank')
  await addTask(page, 'Buy seeds')
  await open(page, 'my-day')
  await page.getByRole('button', { name: 'Add tasks from your lists' }).click()
  await page.getByLabel('Find a task').fill('bank')
  await expect(page.locator('.pick-row')).toHaveCount(1)
  await page.getByRole('button', { name: 'Add to My Day: Ring the bank' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(titles(page)).toHaveText(['Ring the bank'])
})

test('the Focus plan drop-down lists a plan that has not started, and its task names it', async ({ page }) => {
  await extrasOn(page)
  await open(page, 'focus')
  await page.getByLabel('Name').fill('Summer garden')
  await page.getByLabel('Start', { exact: true }).fill('2099-12-24')
  await page.getByLabel('End', { exact: true }).fill('2099-12-31')
  await page.getByRole('button', { name: 'Start plan' }).click()
  await expect(page.getByLabel('Focus plan to show').locator('option')).toHaveText(['Summer garden (starts 24 Dec)'])
  await open(page, 'list/tasks')
  await addTask(page, 'Plant beans')
  await page.getByRole('button', { name: 'Plant beans', exact: true }).click()
  await page.getByLabel('Focus plan', { exact: true }).selectOption('Summer garden')
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('.task .plan-name')).toHaveText('Summer garden')
})

test('closing a task saves it, and a new reminder downloads without closing first', async ({ page }) => {
  await open(page, 'list/tasks')
  await addTask(page, 'Ring the bank')
  await page.getByRole('button', { name: 'Ring the bank', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Save changes' })).toHaveCount(0)
  await page.getByLabel('Title').fill('Ring the new bank')
  await page.getByLabel('Reminder').fill(`${day(1)}T16:30`)
  const [ics] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download reminder' }).click()])
  expect(readFileSync(await ics.path(), 'utf8')).toContain('SUMMARY:Ring the new bank')
  await page.getByLabel('Notes', { exact: true }).fill('Ask for Jo')
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Ring the new bank', exact: true }).click()
  await expect(page.getByLabel('Notes', { exact: true })).toHaveValue('Ask for Jo')
})

test('a task with a blank title will not close, and Cancel changes closes it with the old title', async ({ page }) => {
  await open(page, 'list/tasks')
  await addTask(page, 'Ring the bank')
  await page.getByRole('button', { name: 'Ring the bank', exact: true }).click()
  await page.getByLabel('Title').fill('')
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('aside.detail').getByRole('alert')).toBeVisible()
  await page.getByRole('button', { name: 'Cancel changes' }).click()
  await expect(page.locator('aside.detail')).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(titles(page)).toHaveText(['Ring the bank'])
})

for (const [name, size] of [['a computer', { width: 1280, height: 800 }], ['an iPhone', { width: 390, height: 844 }]] as const) {
  test(`on ${name}, an area's buttons are no taller than its name box, and nothing is wider than the page`, async ({ page }) => {
    await page.setViewportSize(size)
    await extrasOn(page)
    await page.getByLabel('New area').fill('Home')
    await page.getByRole('button', { name: 'Add area' }).click()
    const box = await page.getByLabel('Area name: Home').boundingBox()
    for (const b of ['Rename area: Home', 'Delete area: Home']) {
      const at = await page.getByRole('button', { name: b }).boundingBox()
      expect(at?.height).toBeLessThanOrEqual(box?.height ?? 0)
      expect(at?.width).toBeLessThan(120)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}

test('a due date and a reminder can be cleared, and stay cleared after a reload', async ({ page }) => {
  await open(page, 'list/tasks')
  await addTask(page, 'Ring the bank', day(2))
  await page.getByRole('button', { name: 'Ring the bank', exact: true }).click()
  await page.getByLabel('Reminder').fill(`${day(1)}T16:30`)
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('.task .meta')).toContainText('Reminder')
  await page.getByRole('button', { name: 'Ring the bank', exact: true }).click()
  await page.getByRole('button', { name: 'Clear due date' }).click()
  await page.getByRole('button', { name: 'Clear reminder' }).click()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('.task .meta')).toHaveCount(0)
  await page.reload()
  await expect(titles(page)).toHaveText(['Ring the bank'])
  await expect(page.locator('.task .meta')).toHaveCount(0)
})

test('with the planning extras a task row sets its priority, which stays after a reload and fits a phone screen', async ({ page }) => {
  await extrasOn(page)
  await open(page, 'list/tasks')
  await addTask(page, 'Phone the plumber about the leaking kitchen tap')
  await page.getByLabel('Priority: Phone the plumber about the leaking kitchen tap').selectOption('High')
  await page.reload()
  await expect(page.getByLabel('Priority: Phone the plumber about the leaking kitchen tap')).toHaveValue('high')
  await page.setViewportSize({ width: 375, height: 812 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})

test('Duplicate list opens a copy holding the tasks still to do, and the first list is unchanged', async ({ page }) => {
  await open(page, 'list/tasks')
  await addTask(page, 'Pack the tent')
  await addTask(page, 'Book the site')
  await page.getByRole('checkbox', { name: 'Complete: Book the site' }).click()
  await expect(titles(page)).toHaveText(['Pack the tent'])
  await page.getByText('List options').click()
  await page.getByRole('button', { name: 'Duplicate list' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Tasks copy' })).toBeVisible()
  await expect(titles(page)).toHaveText(['Pack the tent'])
  await page.reload()
  await expect(titles(page)).toHaveText(['Pack the tent'])
  await open(page, 'list/tasks')
  await expect(titles(page)).toHaveText(['Pack the tent'])
})

test('Print list prints only the list heading and its tasks', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { document.body.dataset.printed = 'yes' } })
  await open(page, 'list/tasks')
  await addTask(page, 'Buy rope')
  await page.getByText('List options').click()
  await page.getByRole('button', { name: 'Print list' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'yes')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('heading', { level: 1, name: 'Tasks' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Buy rope', exact: true })).toBeVisible()
  for (const hidden of ['nav.sidebar', 'details.list-tools', 'form.add-task', '.task .star', 'form[role="search"]']) await expect(page.locator(hidden).first()).toBeHidden()
})

test('a list given a colour tints its page and its menu icon, and keeps it after a reload', async ({ page }) => {
  await open(page, 'list/tasks')
  await addTask(page, 'Water the plants')
  await page.getByText('List options').click()
  await page.getByLabel('Colour').selectOption('Green')
  await expect(page.locator('section.task-view')).toHaveAttribute('data-colour', 'green')
  await page.reload()
  await expect(page.locator('section.task-view')).toHaveAttribute('data-colour', 'green')
  const link = page.locator('nav.sidebar').getByRole('link', { name: /^Tasks/ })
  await expect(link).toHaveAttribute('data-colour', 'green')
  expect(await page.locator('section.task-view > h1').evaluate((h) => getComputedStyle(h).color)).not.toBe(await page.locator('nav.sidebar .name').first().evaluate((n) => getComputedStyle(n).color))
})
