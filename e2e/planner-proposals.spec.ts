import { test, expect, type Page } from '@playwright/test'

// "Let Claude propose a change to settings, layouts or saved searches, which you accept in the app".
// The browser's own private folder stands in for the person's folder, so Claude's copy is a real file beside theirs.
const readFile = (page: Page, name: string) =>
  page.evaluate(async (n) => {
    try {
      const folder = await navigator.storage.getDirectory()
      return await (await (await folder.getFileHandle(n)).getFile()).text()
    } catch {
      return ''
    }
  }, name)

test("a change Claude proposes in its copy shows in Settings, changes nothing until accepted, and takes effect on Accept", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { showDirectoryPicker: () => navigator.storage.getDirectory() })
  })
  await page.goto('./planner/#/planner/settings')
  await page.getByRole('button', { name: 'Use a folder' }).click()
  await expect.poll(() => readFile(page, 'planner.json')).toContain('"version": 1')
  await page.getByRole('button', { name: 'Let Claude edit' }).click()
  await expect.poll(() => readFile(page, 'planner-claude.json')).toContain('"version": 1')

  // Claude writes two proposals into its own copy, as its tool's propose call would.
  await page.evaluate(async () => {
    const folder = await navigator.storage.getDirectory()
    const handle = await folder.getFileHandle('planner-claude.json')
    const data = JSON.parse(await (await handle.getFile()).text())
    data.proposals = [
      { id: 'p1', updatedAt: '2026-01-01T00:00:00.000Z', why: 'You asked to move tasks without dragging.', change: { kind: 'setting', setting: 'moveButtons', value: true } },
      { id: 'p2', updatedAt: '2026-01-01T00:00:00.000Z', why: '', change: { kind: 'layout', name: 'Bug report', fields: ['notes', 'due'] } },
    ]
    const writable = await handle.createWritable()
    await writable.write(JSON.stringify(data))
    await writable.close()
  })
  await page.getByRole('button', { name: 'Sync now' }).click()

  // "Planner: show a notice outside Settings when Claude has proposed a change": the menu counts them from any page.
  await page.goto('./planner/#/planner/my-day')
  const settingsLink = page.getByRole('navigation', { name: 'Planner' }).locator('a[href="#/planner/settings/proposals"]')
  await expect(settingsLink).toHaveText('Settings2 proposed changes')
  await settingsLink.click()
  await expect(page.locator('#proposals-title')).toBeFocused()

  const moveButtons = page.getByLabel('Show move up and down buttons')
  await expect(page.getByText('Turn the Move up and Move down buttons on.')).toBeVisible()
  await expect(page.getByText("Proposed by Claude. Claude's reason: You asked to move tasks without dragging.")).toBeVisible()
  await expect(page.getByText('Add the task layout "Bug report", showing Notes, Due date.')).toBeVisible()
  await expect(moveButtons).not.toBeChecked()
  await expect(page.getByRole('heading', { name: 'Bug report' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Accept: Turn the Move up and Move down buttons on.' }).click()
  await expect(moveButtons).toBeChecked()
  await page.getByRole('button', { name: 'Dismiss: Add the task layout "Bug report", showing Notes, Due date.' }).click()
  await expect(page.getByText(/^No changes are proposed\./)).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Planner' }).locator('a[href="#/planner/settings"]')).toHaveText('Settings')
  await expect.poll(() => readFile(page, 'planner.json')).toContain('"moveButtons": true')
  // Each answer is saved on its own, so wait for the second; a read while the file is being replaced gives '' and is tried again.
  type Saved = { settings: { layouts?: unknown[] }; proposals: { id: string; deleted?: boolean }[] }
  await expect.poll(async () => {
    const text = await readFile(page, 'planner.json')
    if (text === '') return null
    const saved = JSON.parse(text) as Saved
    return { layouts: saved.settings.layouts ?? [], closed: saved.proposals.map((p) => [p.id, p.deleted]) }
  }).toEqual({ layouts: [], closed: [['p1', true], ['p2', true]] })

  // Claude's copy still holds both proposals as they were; the person's closed ones stay closed after another merge.
  await page.getByRole('button', { name: 'Sync now' }).click()
  await expect(page.getByText(/^No changes are proposed\./)).toBeVisible()
})
