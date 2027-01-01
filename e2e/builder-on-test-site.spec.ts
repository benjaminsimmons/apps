import { test, expect } from '@playwright/test'
import { addAgentTask, reviewedWork, useFolder } from './planner-agent-helpers.ts'

// "Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early".
test('a reviewed build waits for Ben only once it is on the test site; until then its Work order says why not', async ({ page }) => {
  const failed = { name: 'on the test site', passed: false, at: '2027-03-05T11:00:00.000Z', output: 'browser tests failed' }
  await useFolder(page)
  await addAgentTask(page, 'planner-claude.json', { id: 'there', title: 'Build on the test site', work: reviewedWork })
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'stuck', title: 'Build not there yet', work: { ...reviewedWork, checks: [failed] } })
  await page.getByRole('button', { name: 'Sync now' }).click()

  await page.goto('./builder/#/builder/waiting')
  const waiting = page.getByRole('region', { name: 'Work to approve (1)' })
  await expect(waiting.getByRole('article', { name: 'Build on the test site' })).toBeVisible()
  await expect(waiting.getByText('Build not there yet')).toHaveCount(0)
  const going = page.getByRole('region', { name: 'Being worked on (1)' }).getByRole('article', { name: 'Build not there yet' })
  await expect(going.getByText('Going onto the test site')).toBeVisible()

  await page.goto('./builder/#/builder/list/' + listId + '?task=stuck')
  const order = page.getByRole('region', { name: 'Work order' })
  await expect(order.getByText('Going onto the test site')).toBeVisible()
  await expect(order.getByText('Not on the test site yet. The last try stopped: browser tests failed. The runner tries again on each pass.')).toBeVisible()
})
