import { expect, type Page } from '@playwright/test'

// Shared by the work-order end-to-end tests. The browser's own private folder stands in for the person's folder,
// so each agent's copy is a real file beside theirs.
export const readFile = (page: Page, name: string): Promise<string> =>
  page.evaluate(async (n) => {
    try {
      const folder = await navigator.storage.getDirectory()
      return await (await (await folder.getFileHandle(n)).getFile()).text()
    } catch {
      return ''
    }
  }, name)

/** The file's JSON, read again until it is whole: a read while Planner is writing the file can find it empty or cut
 * short, and a parse that throws inside expect.poll fails the test at once instead of polling again. */
export async function readJson(page: Page, name: string, timeout = 5_000): Promise<ReturnType<typeof JSON.parse>> {
  const until = Date.now() + timeout
  for (;;) {
    const text = await readFile(page, name)
    try {
      return JSON.parse(text)
    } catch (err) {
      if (Date.now() > until) throw err
    }
    await page.waitForTimeout(50)
  }
}

/** Opens Settings, keeps tasks in the private folder, and presses Let <agent> edit for each agent named. */
export async function useFolder(page: Page, agents: string[] = ['Claude']): Promise<void> {
  await page.addInitScript(() => {
    Object.assign(window, { showDirectoryPicker: () => navigator.storage.getDirectory() })
  })
  await page.goto('./planner/#/planner/settings')
  await page.getByRole('button', { name: /^(Use a folder|Choose another folder)$/ }).click()
  await expect.poll(() => readFile(page, 'planner.json')).toContain('"version": 1')
  for (const agent of agents) {
    await page.getByRole('button', { name: `Let ${agent} edit` }).click()
    await expect.poll(() => readFile(page, `planner-${agent.toLowerCase()}.json`)).toContain('"version": 1')
  }
}

/** Switches Coding with AI on in App Builder's Settings and waits until it is saved ("Planner: a setting that turns on coding with AI"). */
export async function turnOnCoding(page: Page): Promise<void> {
  await page.goto('./builder/#/builder/settings')
  await page.getByLabel('Turn on coding with AI').check()
  await expect.poll(async () => (await readJson(page, 'planner.json')).settings.codingWithAi).toBe(true)
}

const AT = '2027-03-05T10:00:00.000Z'

/** Adds a task to an agent's copy, as its runner would, and returns the list it is in. */
export async function addAgentTask(page: Page, file: string, task: Record<string, unknown>): Promise<string> {
  return page.evaluate(async ({ file, task, at }) => {
    const folder = await navigator.storage.getDirectory()
    const handle = await folder.getFileHandle(file)
    const data = JSON.parse(await (await handle.getFile()).text())
    data.tasks.push({
      listId: data.lists[0].id, done: false, important: false, myDay: null, due: null, remind: null,
      repeat: 'none', notes: '', steps: [], priority: '', focusId: null, createdAt: at, completedAt: null, updatedAt: at, ...task,
    })
    const writable = await handle.createWritable()
    await writable.write(JSON.stringify(data))
    await writable.close()
    return data.lists[0].id as string
  }, { file, task, at: AT })
}

/** A work order built by Qwen, tested by Claude, with Gemini's build review in round 1, on the test site. */
export const reviewedWork = {
  roles: { build: 'qwen', test: 'claude' },
  steps: [
    { role: 'build', agent: 'qwen', attempts: 2, minutes: 14, result: 'passed', at: AT },
    { role: 'test', agent: 'claude', attempts: 1, minutes: 3, result: 'passed', at: AT },
  ],
  checks: [{ name: 'vitest', passed: true, at: AT }, { name: 'on the test site', passed: true, at: AT, output: 'test build 2306: https://github.com/o/r/pull/91' }],
  cost: { claudeTokens: 1200, geminiTokens: 300, qwenMinutes: 14 },
  documents: [
    { type: 'build review', round: 1, body: 'The Agents page lists each role.\nThe switch saves at once.', submittedAt: AT, by: 'gemini' },
    { type: 'walkthrough', round: 1, body: 'Open Settings.\nPress Agents.\nYou should see each role.', submittedAt: AT, by: 'claude' },
  ],
}
