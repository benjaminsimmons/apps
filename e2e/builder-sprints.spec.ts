import { test, expect, type Page } from '@playwright/test'
import { join } from 'node:path'

// "App Builder: one Sprints page and menu box, with only Focus plans left in Planner".
const open = async (page: Page, view: string) => {
  // The planning extras are switched on in Planner's Settings; everything else is in App Builder.
  const app = view === 'settings' || view === 'focus' ? 'planner' : 'builder'
  await page.goto(`./${app}/#/${app}/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}
const extras = async (page: Page) => {
  await open(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
}
const startSprint = async (page: Page, name: string, goal = '') => {
  await open(page, 'sprints')
  const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Start sprint' }) })
  if (await page.getByRole('button', { name: 'New sprint' }).count() > 0) await page.getByRole('button', { name: 'New sprint' }).click()
  await form.getByLabel('Name').fill(name)
  await form.getByLabel('Goal').fill(goal)
  await form.getByLabel('Start', { exact: true }).fill('2020-01-01')
  await form.getByLabel('End', { exact: true }).fill('2099-12-31')
  await form.getByRole('button', { name: 'Start sprint' }).click()
  await expect(page.getByLabel('Sprint', { exact: true }).locator('option:checked')).toHaveText(name)
}
const addTasks = async (page: Page, titles: string[]) => {
  await open(page, 'list/tasks')
  for (const title of titles) {
    await page.getByLabel('Add a task').fill(title)
    await page.getByLabel('Add a task').press('Enter')
  }
}
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS !== undefined) await page.screenshot({ path: join(process.env.SHOTS, name + '.png'), fullPage: true })
}

test('a sprint is planned, worked through and reviewed on one page in App Builder, and never shows in Planner', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await extras(page)
  await startSprint(page, 'Make every one of the apps easier to use on a phone', 'Fewer taps')
  await addTasks(page, ['Wash the windows', 'Mow the lawn'])

  // Dragged from a list onto the one box in the menu.
  const box = page.locator('.running-plan')
  await page.locator('.task', { hasText: 'Wash the windows' }).dragTo(box)
  await expect(box).toContainText('0 of 1 done')
  // The whole name shows, on more than one line.
  const name = box.locator('.name')
  expect(await name.evaluate((el) => el.scrollWidth <= el.clientWidth && el.clientHeight > 30)).toBe(true)

  await box.getByRole('link').click()
  await expect(page.getByRole('link', { name: 'Progress' })).toHaveAttribute('aria-current', 'page')
  await shot(page, 'sprints-progress')
  await page.getByRole('button', { name: 'Wash the windows', exact: true }).click()
  await expect(page.getByLabel('Sprint', { exact: true }).last().locator('option:checked')).toHaveText('Make every one of the apps easier to use on a phone')
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Progress' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('checkbox', { name: 'Complete: Wash the windows' }).check()
  await expect(box).toContainText('1 of 1 done')
  await page.getByRole('link', { name: 'Review', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Done so far (1)' })).toBeVisible()
  await shot(page, 'sprints-review')

  // Planner has Focus plans only.
  await open(page, 'focus')
  await expect(page.getByText('No Focus plan yet. Start one below.')).toBeVisible()
  await expect(page.locator('.running-plan')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText(/sprint/i)
  await page.getByLabel('Name').fill('Spring clean')
  await page.getByRole('button', { name: 'Start plan' }).click()
  await expect(page.locator('.running-plan')).toContainText('Focus plan')
  await shot(page, 'sprints-planner')

  // Finished, its review stays, and a link from before opens it.
  await open(page, 'sprints')
  await expect(page.getByLabel('Sprint', { exact: true }).locator('option')).toHaveCount(1)
  await page.getByRole('button', { name: /^Finish this sprint/ }).click()
  await expect(page.getByRole('heading', { name: 'Done (1)' })).toBeVisible()
  const id = await page.getByLabel('Sprint', { exact: true }).inputValue()
  await page.goto('./planner/#/planner/sprint-review/' + id)
  await expect(page.getByRole('heading', { name: 'Done (1)' })).toBeVisible()
})

// "Sprint planning mode for iphone": a sprint's tasks chosen on a phone-sized screen with taps only, each saved at once.
test('on a phone, the tasks of a saved search are tapped into In sprint or Not in sprint, can move back, and stay after a reload', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await extras(page)
  await startSprint(page, 'Holiday sprint')
  await addTasks(page, ['Book the ferry', 'Do my tax return', 'Pack the car'])
  await open(page, 'advanced-search')
  await page.getByLabel('Name').fill('Everything open')
  await page.getByRole('button', { name: 'Save search' }).click()
  await expect(page.getByText('Search saved.')).toBeVisible()

  await open(page, 'sprints')
  await expect(page.getByRole('link', { name: 'Choose tasks' })).toHaveAttribute('aria-current', 'page')
  await page.getByLabel('Choose from').selectOption({ label: 'Everything open' })
  await expect(page.getByRole('button', { name: 'Not decided 3', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'In sprint: Book the ferry', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Not decided 2', exact: true }), 'the page stays on Choose tasks').toBeVisible()
  await page.getByRole('button', { name: 'Not in sprint: Do my tax return', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Not decided 1', exact: true })).toBeVisible()
  await expect(page.getByText('In the sprint: 1 task')).toBeVisible()
  await shot(page, 'sprints-choose-phone')

  await page.reload()
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await page.getByRole('link', { name: 'Choose tasks' }).click()
  await page.getByRole('button', { name: 'Not in sprint 1', exact: true }).click()
  await page.getByRole('button', { name: 'In sprint: Do my tax return', exact: true }).click()
  await page.getByRole('button', { name: 'In sprint 2', exact: true }).click()
  await expect(page.getByRole('list', { name: 'In sprint' }).getByRole('button', { name: 'Do my tax return', exact: true })).toBeVisible()
  const filters = page.getByRole('group', { name: 'Filter' }).getByRole('button')
  const tops = await filters.evaluateAll((all) => all.map((b) => Math.round(b.getBoundingClientRect().top)))
  expect(new Set(tops).size, 'one row').toBe(1)

  const { default: AxeBuilder } = await import('@axe-core/playwright')
  for (const tab of ['Choose tasks', 'Progress', 'Review']) {
    await page.getByRole('link', { name: tab, exact: true }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), tab).toBeLessThanOrEqual(375)
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      const { violations } = await new AxeBuilder({ page }).include('.sprints').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      expect(violations.map((v) => `${tab} ${scheme}: ${v.id} (${v.nodes.length})`)).toEqual([])
    }
  }
  await page.emulateMedia({ colorScheme: 'light' })
  await page.getByRole('link', { name: 'Progress', exact: true }).click()
  await shot(page, 'sprints-progress-phone')
})

test('the menu keeps the sprint last looked at', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await extras(page)
  await startSprint(page, 'Early sprint')
  await startSprint(page, 'Late sprint')
  await expect(page.locator('.running-plan .name')).toHaveText('Late sprint')
  await page.getByLabel('Sprint', { exact: true }).selectOption({ label: 'Early sprint' })
  await expect(page.locator('.running-plan .name')).toHaveText('Early sprint')
  await page.reload()
  await expect(page.locator('.running-plan .name')).toHaveText('Early sprint')
})
