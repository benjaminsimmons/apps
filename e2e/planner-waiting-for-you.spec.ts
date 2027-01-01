import { test, expect } from '@playwright/test'
import { addAgentTask, reviewedWork, useFolder } from './planner-agent-helpers.ts'

// "Planner: name the waiting page for whoever uses Planner": no screen names Ben, with work waiting.
const PAGES = ['my-day', 'important', 'planned', 'summary', 'transfer', 'settings', 'guide', 'how-it-works', 'focus', 'for-ai',
  'search?q=Agents', 'advanced-search']

test('the waiting page is "Waiting for you", and no Planner screen says "Ben", with a task waiting', async ({ page }) => {
  await useFolder(page)
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'a', title: 'Add the Agents page', waiting: 'build', work: reviewedWork })
  await addAgentTask(page, 'planner-claude.json', { id: 'b', title: 'Plan the shed', waiting: 'plan' })
  await page.getByRole('button', { name: 'Sync now' }).click()

  await expect(page.getByRole('navigation', { name: 'Planner' }).getByRole('link', { name: /^Waiting for you/ })).toHaveCount(0)
  // A link kept from before opens App Builder's page.
  await page.goto('./planner/#/planner/waiting')
  const menu = page.getByRole('navigation', { name: 'App Builder' })
  await expect(menu.getByRole('link', { name: /^Waiting for you/ })).toContainText('2')
  await menu.getByRole('link', { name: /^Waiting for you/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Waiting for you' })).toBeVisible()
  await expect(page.getByText('2 tasks are waiting for you.')).toBeVisible()

  for (const view of PAGES) {
    await page.goto('./planner/#/planner/' + view)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.locator('body'), view).not.toContainText(/\bBen\b/)
  }
  // The list and the task's details, with its work order and the field it waits on.
  for (const view of ['list/' + listId, 'list/' + listId + '?task=a', 'list/' + listId + '?task=b']) {
    await page.goto('./planner/#/planner/' + view)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('body'), view).not.toContainText(/\bBen\b/)
  }
  await expect(page.getByLabel('Waiting for you')).toBeVisible()
  for (const view of ['waiting', 'agents', 'review/a?doc=build%20review', 'sprint-pick', 'focus', 'settings', 'guide', 'how-it-works', 'list/' + listId + '?task=a']) {
    await page.goto('./builder/#/builder/' + view)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.locator('body'), view).not.toContainText(/\bBen\b/)
  }
})
