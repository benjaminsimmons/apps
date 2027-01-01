import { test, expect, type Page } from '@playwright/test'

// A list's grid: the List or Grid choice, its columns, editing in place, the full-width page, and what waits for Ben.
const open = async (page: Page, view: string) => {
  await page.goto(`./planner/#/planner/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}
const addTask = async (page: Page, title: string) => {
  await page.getByLabel('Add a task').fill(title)
  await page.getByLabel('Add a task').press('Enter')
  await expect(page.getByText(title, { exact: true }).first()).toBeVisible()
}

test('a list shown as a grid stays a grid after a reload, and other lists keep their rows', async ({ page }) => {
  await open(page, 'list/tasks')
  await addTask(page, 'Water the plants')
  await page.getByText('List options').click()
  await page.getByRole('radio', { name: 'Grid' }).check()
  await expect(page.locator('.search-grid').getByRole('button', { name: 'Open: Water the plants' })).toBeVisible()
  await page.reload()
  await expect(page.locator('.search-grid').getByRole('button', { name: 'Open: Water the plants' })).toBeVisible()
  await page.getByLabel('New list').fill('Garden')
  await page.getByRole('button', { name: 'Add list' }).click()
  await page.locator('nav.sidebar').getByRole('link', { name: /^Garden/ }).click()
  // Wait for the list to open: a task added before then goes to the grid list, where titles are text boxes getByText cannot see.
  await expect(page.getByRole('heading', { level: 1, name: 'Garden' })).toBeVisible()
  await addTask(page, 'Rake leaves')
  await expect(page.locator('.search-grid')).toHaveCount(0)
  await expect(page.locator('ul.tasks').getByRole('button', { name: 'Rake leaves', exact: true })).toBeVisible()
})

test('a list with a task layout shows its fields on each row and as grid columns, in the layout order', async ({ page }) => {
  await page.goto('./planner/#/planner/settings')
  await page.getByLabel('New field').fill('Supplier')
  await page.getByRole('button', { name: 'Add field' }).click()
  await page.getByLabel('New layout').fill('Buying')
  await page.getByRole('button', { name: 'Add layout' }).click()
  const form = page.getByRole('group', { name: 'Buying' })
  for (const name of ['List', 'Due date', 'Reminder', 'Repeat', 'Done when', 'Waiting for you', 'Steps']) await form.getByRole('button', { name: 'Remove: ' + name }).click()
  await form.getByRole('button', { name: 'Move up: Supplier' }).click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await open(page, 'list/tasks')
  await addTask(page, 'Buy paint')
  await page.getByText('List options').click()
  await page.getByLabel('Task layout').selectOption({ label: 'Buying' })
  await page.getByRole('button', { name: 'Buy paint', exact: true }).click()
  const panel = page.getByRole('dialog')
  await panel.getByLabel('Supplier').fill('Acme')
  await panel.getByLabel('Notes', { exact: true }).fill('Two tins of white')
  await panel.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('.task .meta').first()).toHaveText('Supplier: Acme · Notes: Two tins of white')
  await page.getByRole('radio', { name: 'Grid' }).check()
  await expect(page.locator('.search-grid th')).toHaveText(['Title', 'Supplier', 'Notes'])
})

test('grid cells change their task in place, on a list and in search results, and keep the change after a reload', async ({ page }) => {
  await page.goto('./planner/#/planner/settings')
  for (const [name, type] of [['Supplier', 'Text'], ['Tins', 'Number'], ['Approved', 'Check box']]) {
    await page.getByLabel('New field').fill(name)
    await page.getByLabel('Type', { exact: true }).selectOption({ label: type })
    await page.getByRole('button', { name: 'Add field' }).click()
  }
  await open(page, 'list/tasks')
  await addTask(page, 'Buy paint')
  await page.getByText('List options').click()
  await page.getByRole('radio', { name: 'Grid' }).check()
  const grid = page.locator('.search-grid')
  await grid.getByLabel('Title: Buy paint').fill('Buy white paint')
  await grid.getByLabel('Title: Buy paint').press('Enter')
  await grid.getByLabel('Due date: Buy white paint').fill('2027-04-01')
  await grid.getByLabel('Repeat: Buy white paint').selectOption({ label: 'Every week' })
  await grid.getByLabel('Supplier: Buy white paint').fill('Acme')
  await grid.getByLabel('Tins: Buy white paint').fill('3')
  await grid.getByLabel('Tins: Buy white paint').press('Tab')
  await grid.getByLabel('Approved: Buy white paint').check()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await expect(grid.getByLabel('Due date: Buy white paint')).toHaveValue('2027-04-01')
  await expect(grid.getByLabel('Repeat: Buy white paint')).toHaveValue('weekly')
  await expect(grid.getByLabel('Supplier: Buy white paint')).toHaveValue('Acme')
  await expect(grid.getByLabel('Tins: Buy white paint')).toHaveValue('3')
  await expect(grid.getByLabel('Approved: Buy white paint')).toBeChecked()

  await open(page, 'advanced-search')
  await page.getByLabel('Grid').check()
  await page.locator('.search-grid').getByLabel('Tins: Buy white paint').fill('5')
  await page.locator('.search-grid').getByLabel('Tins: Buy white paint').press('Enter')
  await open(page, 'list/tasks')
  await expect(grid.getByLabel('Tins: Buy white paint')).toHaveValue('5')
})

test('a grid fills the page from the left and scrolls inside itself, and Hide menu is remembered after a reload', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await open(page, 'list/tasks')
  await addTask(page, 'Buy paint')
  await page.getByText('List options').click()
  await page.getByRole('radio', { name: 'Grid' }).check()
  const grid = page.locator('.search-grid')
  const sizes = () => page.evaluate(() => {
    const g = document.querySelector('.search-grid') as HTMLElement
    return { page: document.documentElement.scrollWidth, window: document.documentElement.clientWidth, grid: g.clientWidth, inside: g.scrollWidth }
  })
  const wide = await sizes()
  expect(wide.page).toBe(wide.window)
  expect(wide.inside).toBeGreaterThan(wide.grid)
  const left = async () => (await page.locator('main#main').boundingBox())?.x ?? -1
  const before = await left()
  expect((await grid.boundingBox())?.width ?? 0).toBeGreaterThan(1024 - before - 80)

  await page.getByRole('button', { name: 'Hide menu' }).click()
  await expect(page.locator('nav.sidebar')).toBeHidden()
  expect(await left()).toBe(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Show menu' })).toBeVisible()
  await expect(page.locator('nav.sidebar')).toBeHidden()
  await page.getByRole('button', { name: 'Show menu' }).click()
  await expect(page.locator('nav.sidebar')).toBeVisible()
  expect(await left()).toBe(before)
})

test('Waiting for you lists plans and builds; Approve and Ask for changes clear them, the latter with a dated note', async ({ page }) => {
  await open(page, 'list/tasks')
  for (const [title, kind] of [['Plan the shed', 'Plan to approve'], ['Build the shed', 'Build to check']]) {
    await addTask(page, title)
    await page.getByRole('button', { name: title, exact: true }).click()
    await page.getByRole('dialog').getByLabel('Waiting for you').selectOption({ label: kind })
    await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()
    await expect(page.locator('.task').filter({ hasText: title }).locator('.meta .waiting')).toHaveText(kind)
  }
  await page.locator('nav.sidebar').getByRole('link', { name: /^Waiting for you/ }).click()
  await expect(page.getByRole('region', { name: 'Plans to approve (1)' })).toContainText('Plan the shed')
  await expect(page.getByRole('region', { name: 'Builds to check (1)' })).toContainText('Build the shed')
  await page.getByRole('button', { name: 'Approve: Plan the shed' }).click()
  await page.getByRole('button', { name: 'Ask for changes: Build the shed' }).click()
  await page.getByLabel('What should change: Build the shed').fill('Add a window')
  await page.getByRole('button', { name: 'Send back' }).click()
  await expect(page.getByText('Nothing is waiting for you.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Nothing is waiting for you.')).toBeVisible()
  await open(page, 'list/tasks')
  await page.getByRole('button', { name: 'Build the shed', exact: true }).click()
  await expect(page.getByRole('dialog').getByLabel('Notes', { exact: true })).toHaveValue(/^\d{4}-\d{2}-\d{2}: Changes asked for: Add a window$/)
})
