import { test, expect, type Page } from '@playwright/test'

// The browser's own private folder stands in for the one a person would pick, so the folder and its files are real.
// Reading it fails for a moment while the app is replacing the file, so that counts as nothing yet and is tried again.
const folderFile = (page: Page) =>
  page.evaluate(async () => {
    try {
      const folder = await navigator.storage.getDirectory()
      const file = await (await folder.getFileHandle('planner.json')).getFile()
      return await file.text()
    } catch {
      return ''
    }
  })
const useFolder = async (page: Page) => {
  await page.goto('./planner/#/planner/settings')
  await page.getByRole('button', { name: 'Use a folder' }).click()
  await expect.poll(() => page.evaluate(() => Object.values(window.localStorage).includes('folder'))).toBe(true)
}

test('a new device that opens an existing folder keeps its settings', async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { showDirectoryPicker: () => navigator.storage.getDirectory() })
  })
  await useFolder(page)
  const extras = page.getByLabel('Show areas, priorities and Focus plans')
  await extras.check()
  await expect.poll(() => folderFile(page)).toContain('"extras": true')

  // A new device: nothing kept in the browser, and an empty Planner on the page when the folder is picked.
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
  await expect(extras).not.toBeChecked()
  await useFolder(page)
  await expect(extras).toBeChecked()

  // A change made now is saved with the settings still on.
  await page.goto('./planner/#/planner/list/tasks')
  await page.getByLabel('Add a task').fill('Water the plants')
  await page.getByLabel('Add a task').press('Enter')
  await expect.poll(() => folderFile(page)).toContain('Water the plants')
  await expect.poll(() => folderFile(page)).toContain('"extras": true')
})
