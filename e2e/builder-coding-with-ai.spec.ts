import { test, expect, type Page } from '@playwright/test'
import { addAgentTask, readJson, turnOnCoding, useFolder } from './planner-agent-helpers.ts'

// "Planner: a setting that turns on coding with AI".
const menu = (page: Page) => page.getByRole('navigation', { name: 'App Builder' })

test('A new file shows none of the coding with AI screens, and switching Coding with AI on in Settings shows them all', async ({ page }) => {
  await useFolder(page)
  await page.goto('./builder/#/builder/settings')
  await page.getByLabel('Repository', { exact: true }).fill('octo-org/planner')
  await page.getByRole('button', { name: 'Save repository' }).click()
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'b', title: 'Tidy the menu', branch: 'tidy-menu' })
  await page.getByRole('button', { name: 'Sync now' }).click()
  await page.goto('./builder/#/builder/list/' + listId)
  await expect(page.getByRole('button', { name: 'Tidy the menu', exact: true })).toBeVisible()

  // Off: a new file has no other agent's copy, no Start work or branch review, no Agents page and no Work to approve.
  const settings = async () => {
    await page.goto('./builder/#/builder/settings')
    await expect(page.getByRole('heading', { level: 2, name: 'Coding with AI' })).toBeVisible()
  }
  await settings()
  await expect(page.getByLabel('Turn on coding with AI')).not.toBeChecked()
  await expect(page.getByRole('button', { name: 'Let Qwen edit' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Let Gemini edit' })).toHaveCount(0)
  await page.goto('./builder/#/builder/agents')
  await expect(page.getByText(/^Coding with AI is off/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pause all new work' })).toHaveCount(0)
  await page.goto('./builder/#/builder/list/' + listId + '?task=b')
  await expect(page.getByRole('dialog', { name: 'Task details' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start work', exact: true })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Gemini\'s review of the branch' })).toHaveCount(0)
  await page.goto('./builder/#/builder/waiting')
  await expect(page.getByRole('heading', { level: 1, name: 'Waiting for you' })).toBeVisible()
  await expect(page.getByRole('region', { name: /^Work to approve/ })).toHaveCount(0)

  // On: the switch is saved in the person's own file, never in Claude's copy, and every screen shows.
  await turnOnCoding(page)
  expect((await readJson(page, 'planner-claude.json')).settings.codingWithAi).toBeUndefined()
  await settings()
  await expect(page.getByRole('button', { name: 'Let Qwen edit' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Let Gemini edit' })).toBeVisible()
  await menu(page).getByRole('link', { name: 'Agents' }).click()
  await expect(page.getByRole('button', { name: 'Pause all new work' })).toBeVisible()
  await page.goto('./builder/#/builder/list/' + listId + '?task=b')
  await expect(page.getByRole('button', { name: 'Start work', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Gemini\'s review of the branch' })).toBeVisible()
  await page.goto('./builder/#/builder/waiting')
  await expect(page.getByRole('region', { name: /^Work to approve/ })).toBeVisible()
})
