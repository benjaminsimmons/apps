import { test, expect, type Page } from '@playwright/test'
import { addAgentTask, readJson, turnOnCoding, useFolder } from './planner-agent-helpers.ts'

// "Planner: start work on a task or a Focus plan from Planner".
const workOf = async (page: Page, id: string) => (await readJson(page, 'planner.json')).tasks.find((t: { id: string }) => t.id === id)?.work

test('Start work on a sprint and on one task writes a work order to Ben\'s own file, with roles from the Agents page', async ({ page }) => {
  await useFolder(page)
  await turnOnCoding(page)
  await page.goto('./planner/#/planner/settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await page.goto('./builder/#/builder/sprints')
  await page.getByLabel('Name').fill('Build process')
  await page.getByLabel('Start', { exact: true }).fill('2020-01-01')
  await page.getByLabel('End', { exact: true }).fill('2099-12-31')
  await page.getByRole('button', { name: 'Start sprint' }).click()
  await expect(page.getByRole('link', { name: 'Choose tasks' })).toHaveAttribute('aria-current', 'page')
  await expect.poll(async () => (await readJson(page, 'planner.json')).plans?.length ?? 0).toBe(1)
  const planId = (await readJson(page, 'planner.json')).plans[0].id as string

  await addAgentTask(page, 'planner-claude.json', { id: 'a', title: 'Add Start work', focusId: planId })
  await addAgentTask(page, 'planner-claude.json', { id: 'b', title: 'Rename the waiting page', focusId: planId })
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'c', title: 'Show Qwen\'s tokens' })
  await page.getByRole('button', { name: 'Sync now' }).click()

  // The sprint starts both of its tasks.
  await page.goto('./builder/#/builder/sprints?tab=progress')
  // Each task's own button is beside its title on a computer, and under it on a phone.
  const title = page.getByRole('button', { name: 'Add Start work', exact: true })
  const start = page.getByRole('button', { name: 'Start work: Add Start work' })
  await page.setViewportSize({ width: 1280, height: 800 })
  const [wideTitle, wideStart] = [await title.boundingBox(), await start.boundingBox()]
  expect(wideStart!.x).toBeGreaterThan(wideTitle!.x + 400)
  expect(Math.abs(wideStart!.y + wideStart!.height / 2 - wideTitle!.y - wideTitle!.height / 2)).toBeLessThan(12)
  await page.setViewportSize({ width: 375, height: 812 })
  const [slimTitle, slimStart] = [await title.boundingBox(), await start.boundingBox()]
  expect([slimStart!.x === slimTitle!.x, slimStart!.y >= slimTitle!.y + slimTitle!.height]).toEqual([true, true])
  await page.getByRole('button', { name: /^Start work on all 2 tasks/ }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Work started on 2 tasks.' })).toBeVisible()
  await expect.poll(async () => (await workOf(page, 'a'))?.roles).toEqual({ cards: 'claude', build: 'qwen', test: 'gemini', fix: 'claude', review: 'claude' })
  expect((await workOf(page, 'b'))?.startedAt).toMatch(/^\d{4}-\d\d-\d\dT/)
  expect(await workOf(page, 'c')).toBeUndefined()

  // One task, from its details: the Agents page's first choice for typing the code is used.
  await page.goto('./builder/#/builder/agents')
  await page.getByLabel('First choice for Writing the code').selectOption('claude')
  await page.goto('./builder/#/builder/list/' + listId + '?task=c')
  await page.getByRole('region', { name: 'Start work' }).getByRole('button', { name: 'Start work' }).click()
  await expect(page.getByRole('region', { name: 'Work order' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start work', exact: true })).toHaveCount(0)
  await expect.poll(async () => (await workOf(page, 'c'))?.roles.build).toBe('claude')

  // The work orders are kept after a reload.
  await page.reload()
  await expect(page.getByRole('region', { name: 'Work order' })).toBeVisible()
})
