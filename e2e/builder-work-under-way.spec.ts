import { test, expect } from '@playwright/test'
import { addAgentTask, readJson, useFolder } from './planner-agent-helpers.ts'

const at = '2027-03-05T10:00:00.000Z'
const brief = { type: 'cards', round: 1, body: '# Brief', submittedAt: at, by: 'claude' }
const cost = { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 0 }
const wrote = { role: 'cards', agent: 'claude', attempts: 1, minutes: 2, result: 'passed', at }

// "App Builder: Waiting for you shows what is being worked on now", and "Build queue: when an agent uses up its tries
// at a build or fix, the task tells you and says what you can do".
test('Waiting for you shows the work under way, and a stopped task goes back to the agents with Try again', async ({ page }) => {
  await useFolder(page)
  await addAgentTask(page, 'planner-claude.json', { id: 'g', title: 'Paint the shed', work: { roles: { build: 'qwen' }, steps: [wrote], checks: [], cost, documents: [brief] } })
  await addAgentTask(page, 'planner-claude.json', { id: 's', title: 'Mend the gate', work: { roles: { build: 'qwen' }, steps: [wrote],
    checks: [{ name: 'stopped', passed: false, at, output: 'No agent is left for the build step.' }], cost, documents: [brief] } })
  await page.getByRole('button', { name: 'Sync now' }).click()

  await page.goto('./builder/#/builder/waiting')
  await expect(page.getByText('1 task is waiting for you.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Being worked on (1)' }).getByRole('article', { name: 'Paint the shed' }).getByText('Writing the code, by Qwen')).toBeVisible()
  const stopped = page.getByRole('region', { name: 'Stopped (1)' })
  await expect(stopped.getByText('No agent is left for the build step.')).toBeVisible()

  await stopped.getByRole('button', { name: 'Try again: Mend the gate' }).click()
  await expect(stopped).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Being worked on (2)' }).getByRole('article', { name: 'Mend the gate' })).toBeVisible()
  await expect.poll(async () => typeof (await readJson(page, 'planner.json')).tasks.find((t: { id: string }) => t.id === 's')?.work.triedAgainAt).toBe('string')

  // "App Builder: take one task out of the build queue without stopping the rest".
  await page.getByRole('button', { name: 'Take out of the queue: Paint the shed' }).click()
  const out = page.getByRole('region', { name: 'Taken out of the queue (1)' })
  await expect(page.getByRole('region', { name: 'Being worked on (1)' }).getByRole('article', { name: 'Mend the gate' })).toBeVisible()
  await expect.poll(async () => (await readJson(page, 'planner.json')).tasks.find((t: { id: string }) => t.id === 'g')?.work.queue?.out).toBe(true)
  await out.getByRole('button', { name: 'Start work: Paint the shed' }).click()
  await expect(out).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Being worked on (2)' })).toBeVisible()
})
