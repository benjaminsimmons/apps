import { test, expect, type Page } from '@playwright/test'

// Every app saves through one shared file: a change made in each app is still there after the page reloads, and none touches another's.
const open = async (page: Page, address: string, heading: string) => {
  await page.goto('./#/' + address)
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
}
const saved = (page: Page, file: string, text: string) =>
  expect.poll(() => page.evaluate((name) => window.localStorage.getItem('apps:' + name) ?? '', file)).toContain(text)

test('a change in every app is kept after a reload', async ({ page }) => {
  await open(page, 'planner/list/tasks', 'Tasks')
  await page.getByLabel('Add a task').fill('Water the plants')
  await page.getByLabel('Add a task').press('Enter')
  await saved(page, 'planner.json', 'Water the plants')

  await page.goto('./trip/#/trip/new')
  await page.getByLabel('Trip name').fill('Lisbon')
  await page.getByLabel('First day').fill('2030-05-01')
  await page.getByLabel('Last day').fill('2030-05-04')
  await page.getByRole('button', { name: 'Make trip' }).click()
  await saved(page, 'trip.json', 'Lisbon')

  await page.goto('./menu/#/menu/meals')
  await page.getByLabel('New meal').fill('Pumpkin soup')
  await page.getByRole('button', { name: 'Add meal' }).click()
  await saved(page, 'menu.json', 'Pumpkin soup')

  await page.goto('./exercise/#/exercise/plans')
  await page.getByLabel('New plan').fill('Gentle mornings')
  await page.getByRole('button', { name: 'Make plan' }).click()
  await saved(page, 'exercise.json', 'Gentle mornings')

  await page.goto('./retirement/#/retirement')
  await page.getByLabel('Your age now').fill('40')
  await page.getByLabel('Spending a year in retirement ($)').fill('60,000')
  await page.getByLabel('Scenario name').fill('Stop at 60')
  await page.getByRole('button', { name: 'Save scenario' }).click()
  await saved(page, 'retirement.json', 'Stop at 60')

  await page.goto('./planner/#/planner/list/tasks')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Water the plants', exact: true })).toBeVisible()
  await page.goto('./trip/#/trip/trips')
  await page.reload()
  await expect(page.locator('main').getByText('Lisbon').first()).toBeVisible()
  await page.goto('./menu/#/menu/meals')
  await page.reload()
  await expect(page.locator('ul.meal-list')).toContainText('Pumpkin soup')
  await page.goto('./exercise/#/exercise/plans')
  await page.reload()
  await expect(page.locator('main').getByText('Gentle mornings').first()).toBeVisible()
  await page.goto('./retirement/#/retirement/scenarios')
  await page.reload()
  await expect(page.locator('main').getByText('Stop at 60').first()).toBeVisible()
})
