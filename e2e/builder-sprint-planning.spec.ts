import { test, expect, type Page } from '@playwright/test'

// "Have a sprint planning mode"
const open = async (page: Page, view: string) => {
  // The planning extras are switched on in Planner's Settings; everything else is in App Builder.
  await page.goto(`./#/${view === 'settings' ? 'planner' : 'builder'}/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}
const addPlan = async (page: Page, name: string) => {
  await open(page, 'focus')
  const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Start plan' }) })
  await form.getByLabel('Name').fill(name)
  await form.getByLabel('Start', { exact: true }).fill('2020-01-01')
  await form.getByLabel('End', { exact: true }).fill('2099-12-31')
  await form.getByRole('button', { name: 'Start plan' }).click()
  await expect(page.getByRole('button', { name: 'Finish ' + name })).toBeVisible()
}

test('in sprint planning mode the menu lists each Focus plan with its tasks; tasks dragged from a list, a list\'s grid or search results join a plan, and dragged off leave it', async ({ page }) => {
  await open(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await addPlan(page, 'Spring clean')
  await addPlan(page, 'Garden')
  await open(page, 'list/tasks')
  for (const title of ['Wash the windows', 'Mow the lawn', 'Rake the leaves']) {
    await page.getByLabel('Add a task').fill(title)
    await page.getByLabel('Add a task').press('Enter')
  }

  await page.getByRole('button', { name: 'Sprint planning' }).click()
  const menu = page.getByRole('navigation', { name: 'App Builder' })
  await expect(menu.getByRole('link', { name: /^Waiting for you/ })).toHaveCount(0)
  const spring = menu.getByRole('group', { name: /Spring clean/ })
  const garden = menu.getByRole('group', { name: /Garden/ })

  // From a list page.
  await page.locator('.task', { hasText: 'Wash the windows' }).dragTo(spring)
  await expect(spring.getByRole('link', { name: 'Wash the windows' })).toBeVisible()

  // From a list's grid, where a row is dragged by its Open button (a drag inside a box selects its text).
  await page.getByText('List options').click()
  await page.getByRole('radio', { name: 'Grid' }).check()
  await page.locator('.search-grid').getByRole('button', { name: 'Open: Rake the leaves' }).dragTo(spring)
  await expect(spring.getByRole('link', { name: 'Rake the leaves' })).toBeVisible()
  await page.getByRole('radio', { name: 'List' }).check()

  // From search results (the advanced search grid).
  await open(page, 'advanced-search')
  await page.getByLabel('Grid').check()
  await page.getByRole('row', { name: /Mow the lawn/ }).dragTo(garden)
  await expect(garden.getByRole('link', { name: 'Mow the lawn' })).toBeVisible()

  // Dragged off, it leaves the plan; the mode is kept after a reload.
  await page.reload()
  await menu.getByRole('link', { name: 'Mow the lawn' }).locator('..').dragTo(menu.getByText('Drop a task here to take it off its plan.'))
  await expect(garden.getByText('Drag a task here to add it.')).toBeVisible()

  // Without dragging: the button takes a task off; Task details puts it back.
  await spring.getByRole('button', { name: 'Take "Wash the windows" off Spring clean' }).click()
  await expect(spring.getByRole('link', { name: 'Wash the windows' })).toHaveCount(0)
  await open(page, 'list/tasks')
  await page.getByRole('button', { name: 'Wash the windows', exact: true }).click()
  await page.getByLabel('Focus plan', { exact: true }).selectOption({ label: 'Spring clean' })
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(spring.getByRole('link', { name: 'Wash the windows' })).toBeVisible()

  // Plans can be closed.
  await spring.getByText('Spring clean').first().click()
  await expect(spring.getByRole('link', { name: 'Wash the windows' })).toBeHidden()
})
