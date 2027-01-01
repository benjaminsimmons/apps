import { test, expect, type Page } from '@playwright/test'
import { addAgentTask, readJson, reviewedWork, turnOnCoding, useFolder } from './planner-agent-helpers.ts'

// "Planner: move the app building screens into their own app that uses the same tasks file".
const menu = (page: Page, name = 'App Builder') => page.getByRole('navigation', { name })
const add = async (page: Page, title: string) => {
  await page.getByLabel('Add a task').fill(title)
  await page.getByLabel('Add a task').press('Enter')
  await expect(page.getByRole('button', { name: title, exact: true })).toBeVisible()
}

test('App Builder opens from the app list with the same tasks as Planner; search and filters work, and a change in one shows in the other', async ({ page }) => {
  await page.goto('./planner/#/planner/list/tasks')
  await add(page, 'Tidy the menu')
  await add(page, 'Pack the car')

  await page.goto('./')
  await page.getByRole('link', { name: 'App Builder', exact: true }).click()
  await expect(page).toHaveTitle(/App Builder/)
  await expect(page.getByRole('heading', { level: 1, name: 'Waiting for you' })).toBeVisible()
  await menu(page).getByRole('link', { name: /^Tasks/ }).click()
  await expect(page).toHaveURL(/#\/builder\/list\/tasks$/)
  await expect(page.getByRole('button', { name: 'Pack the car', exact: true })).toBeVisible()

  // Search this list, the search box at the top, and Advanced search all stay in App Builder.
  await page.getByLabel('Search this list').fill('menu')
  await expect(page.getByRole('button', { name: 'Pack the car', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Tidy the menu', exact: true })).toBeVisible()
  await page.getByLabel('Search tasks').fill('car')
  await page.getByLabel('Search tasks').press('Enter')
  await expect(page).toHaveURL(/#\/builder\/search/)
  await expect(page.getByRole('button', { name: 'Pack the car', exact: true })).toBeVisible()
  await page.goto('./builder/#/builder/advanced-search')
  await expect(page.getByRole('heading', { level: 1, name: 'Advanced search' })).toBeVisible()

  // A change here shows in Planner, and one there shows here, straight away.
  await page.goto('./builder/#/builder/list/tasks')
  await add(page, 'Added in App Builder')
  await menu(page).getByRole('link', { name: 'Planner' }).click()
  await menu(page, 'Planner').getByRole('link', { name: /^Tasks/ }).click()
  await expect(page.getByRole('button', { name: 'Added in App Builder', exact: true })).toBeVisible()
  await add(page, 'Added in Planner')
  await page.goto('./builder/#/builder/list/tasks')
  await expect(page.getByRole('button', { name: 'Added in Planner', exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Added in Planner', exact: true })).toBeVisible()
})

test('App Builder and Planner open in two tabs show each other\'s changes', async ({ page, context }) => {
  await useFolder(page)
  const other = await context.newPage()
  await useFolder(other, [])
  await page.goto('./planner/#/planner/list/tasks')
  await other.goto('./builder/#/builder/list/tasks')
  await add(page, 'Typed in Planner')
  await expect.poll(async () => (await readJson(page, 'planner.json')).tasks.length).toBe(1)
  await other.getByRole('button', { name: 'Sync now' }).click()
  await expect(other.getByRole('button', { name: 'Typed in Planner', exact: true })).toBeVisible()
  await add(other, 'Typed in App Builder')
  await expect.poll(async () => (await readJson(page, 'planner.json')).tasks.length).toBe(2)
  await page.getByRole('button', { name: 'Sync now' }).click()
  await expect(page.getByRole('button', { name: 'Typed in App Builder', exact: true })).toBeVisible()
})

test('old addresses of the pages that moved open them in App Builder, with the rest of the address kept', async ({ page }) => {
  await useFolder(page)
  await turnOnCoding(page)
  await addAgentTask(page, 'planner-claude.json', { id: 'a', title: 'Add the Agents page', work: reviewedWork })
  await page.getByRole('button', { name: 'Sync now' }).click()
  await page.goto('./planner/#/planner/review/a?doc=build%20review')
  await expect(page).toHaveURL(/#\/builder\/review\/a\?doc=build(%20|\+| )review$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Review: Add the Agents page' })).toBeVisible()
  await page.goto('./planner/#/planner/agents')
  await expect(page).toHaveURL(/#\/builder\/agents$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Agents' })).toBeVisible()
})

test('Planner shows none of the building screens: a small status and a link on the task, and a link on Waiting for you', async ({ page }) => {
  await useFolder(page)
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'a', title: 'Add the Agents page', work: reviewedWork })
  await page.getByRole('button', { name: 'Sync now' }).click()
  await page.goto('./planner/#/planner/list/' + listId + '?task=a')
  const status = page.getByRole('region', { name: 'App Builder' })
  await expect(status).toContainText('Work order: Waiting for you.')
  await expect(page.getByRole('region', { name: 'Work order' })).toHaveCount(0)
  await status.getByRole('link', { name: 'Open in App Builder' }).click()
  await expect(page.getByRole('region', { name: 'Work order' })).toBeVisible()

  await page.goto('./planner/#/planner/waiting')
  await page.getByRole('link', { name: '1 piece of work waits for you in App Builder' }).click()
  await expect(page.getByRole('article', { name: 'Add the Agents page' })).toBeVisible()
})

for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  test(`App Builder's pages fit and pass the accessibility checks at ${size.width} wide`, async ({ page }) => {
    await page.setViewportSize(size)
    await useFolder(page)
    await turnOnCoding(page)
    await addAgentTask(page, 'planner-claude.json', { id: 'a', title: 'Add the Agents page', work: reviewedWork })
    await page.getByRole('button', { name: 'Sync now' }).click()
    const { default: AxeBuilder } = await import('@axe-core/playwright')
    for (const view of ['waiting', 'agents', 'settings', 'guide', 'how-it-works', 'list/tasks?task=a']) {
      await page.goto('./builder/#/builder/' + view)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth), view).toBeLessThanOrEqual(size.width)
      for (const scheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: scheme })
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        expect(violations.map((v) => `${view} ${scheme}: ${v.id} (${v.nodes.length})`)).toEqual([])
      }
      await page.emulateMedia({ colorScheme: 'light' })
      await page.screenshot({ path: `test-results/builder-${view.split(/[/?]/)[0]}-${size.width}.png` })
    }
  })
}
