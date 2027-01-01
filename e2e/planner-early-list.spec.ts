import { test, expect, type Page } from '@playwright/test'

// "Planner: a list added before your tasks have loaded can be lost"
// The browser's own private folder stands in for the one a person would pick. Reading planner.json is
// slowed on the reload, so a list can be added while "Loading your tasks…" shows.
const folderFile = (page: Page) =>
  page.evaluate(async () => {
    try {
      const folder = await navigator.storage.getDirectory()
      return await (await (await folder.getFileHandle('planner.json')).getFile()).text()
    } catch {
      return ''
    }
  })

test('a list added while the tasks are loading is kept, with the saved tasks', async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { showDirectoryPicker: () => navigator.storage.getDirectory() })
    if (sessionStorage.getItem('slow') !== '1') return
    // As on a device with no copy of its own yet; with one, the tasks show at once.
    indexedDB.deleteDatabase('apps:device-folder')
    const getFile = FileSystemFileHandle.prototype.getFile
    let first = true
    FileSystemFileHandle.prototype.getFile = async function (this: FileSystemFileHandle) {
      const file = await getFile.call(this)
      if (!first || this.name !== 'planner.json') return file
      // The load reads the file as it is now, and its answer comes back three seconds later.
      first = false
      const text = await file.text()
      await new Promise((done) => setTimeout(done, 3000))
      return new File([text], file.name)
    }
  })
  await page.goto('./planner/#/planner/settings')
  await page.getByRole('button', { name: 'Use a folder' }).click()
  await expect.poll(() => page.evaluate(() => Object.values(window.localStorage).includes('folder'))).toBe(true)
  await page.goto('./planner/#/planner/list/tasks')
  await page.getByLabel('Add a task').fill('Saved before the reload')
  await page.getByLabel('Add a task').press('Enter')
  await expect.poll(() => folderFile(page)).toContain('Saved before the reload')

  await page.evaluate(() => sessionStorage.setItem('slow', '1'))
  await page.reload()
  await expect(page.getByText('Loading your tasks…')).toBeVisible()
  await page.getByLabel('New list').fill('Garden')
  await page.getByLabel('New list').press('Enter')
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)

  await expect(page.getByRole('link', { name: /^Garden/ })).toBeVisible()
  await page.getByRole('link', { name: /^Tasks/ }).click()
  await expect(page.getByRole('button', { name: 'Saved before the reload', exact: true })).toBeVisible()
  await expect.poll(() => folderFile(page)).toContain('Garden')
  expect(await folderFile(page)).toContain('Saved before the reload')
})
