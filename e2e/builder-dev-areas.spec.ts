import { test, expect } from '@playwright/test'
import { readJson, turnOnCoding, useFolder } from './planner-agent-helpers.ts'

// "Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner".
test('with Coding with AI on, unticking an area under Development areas hides Start work on its tasks, and the choice is saved', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await useFolder(page)
  await turnOnCoding(page)
  await page.goto('./planner/#/planner/settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  for (const name of ['Apps', 'Home']) {
    await page.getByLabel('New area').fill(name)
    await page.getByRole('button', { name: 'Add area' }).click()
    await expect(page.getByLabel('Area name: ' + name)).toBeVisible()
  }
  await page.getByLabel('New list').fill('Personal')
  await page.getByRole('button', { name: 'Add list' }).click()
  await page.getByRole('link', { name: /^Personal/ }).click()
  await page.locator('details.list-tools summary').click()
  await page.getByLabel('Move to area').selectOption({ label: 'Home' })
  await page.getByLabel('Add a task').fill('Do my tax return')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Do my tax return', exact: true }).click()
  await page.getByRole('link', { name: 'Open in App Builder' }).click()
  await expect(page.getByRole('button', { name: 'Start work', exact: true })).toBeVisible()
  const taskPage = page.url()

  await page.goto('./builder/#/builder/settings')
  const areas = page.getByRole('group', { name: 'Development areas' })
  await expect(areas.getByLabel('Home')).toBeChecked()
  await areas.getByLabel('Home').uncheck()
  await expect.poll(async () => (await readJson(page, 'planner.json')).settings.devAreas?.length).toBe(1)
  await page.goto(taskPage)
  await expect(page.getByRole('heading', { name: 'Do my tax return' }).or(page.getByLabel('Title'))).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start work', exact: true })).toHaveCount(0)
})

// "Planner: show development areas only in App Builder".
test('a development area leaves Planner and stays in App Builder, and search still finds its tasks', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await useFolder(page)
  await turnOnCoding(page)
  await page.goto('./planner/#/planner/settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  for (const name of ['Apps', 'Home']) {
    await page.getByLabel('New area').fill(name)
    await page.getByRole('button', { name: 'Add area' }).click()
    await expect(page.getByLabel('Area name: ' + name)).toBeVisible()
  }
  await page.getByLabel('New list').fill('Menu app')
  await page.getByRole('button', { name: 'Add list' }).click()
  await page.getByRole('link', { name: /^Menu app/ }).click()
  await page.locator('details.list-tools summary').click()
  await page.getByLabel('Move to area').selectOption({ label: 'Apps' })
  await page.getByLabel('Add a task').fill('Fix the oven page today')
  await page.getByLabel('Add a task').press('Enter')
  await page.goto('./planner/#/planner/my-day')
  await expect(page.getByRole('main').getByText('Fix the oven page')).toBeVisible()

  await page.goto('./builder/#/builder/settings')
  await page.getByRole('group', { name: 'Development areas' }).getByLabel('Home').uncheck()
  await expect.poll(async () => (await readJson(page, 'planner.json')).settings.devAreas?.length).toBe(1)
  await expect(page.getByRole('link', { name: /^Menu app/ })).toBeVisible()
  // A list made in App Builder stays there.
  await page.getByLabel('New list').fill('Budget app')
  await page.getByRole('button', { name: 'Add list' }).click()
  await expect(page.getByRole('link', { name: /^Budget app/ })).toBeVisible()
  await page.goto('./planner/#/planner/my-day')
  await expect(page.getByRole('heading', { name: 'My Day' })).toBeVisible()
  await expect(page.getByRole('main').getByText('Fix the oven page')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /^(Menu|Budget) app/ })).toHaveCount(0)
  await page.goto('./planner/#/planner/search?q=oven')
  await expect(page.getByRole('main').getByText('Fix the oven page')).toBeVisible()
})
