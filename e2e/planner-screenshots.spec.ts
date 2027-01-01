import { test, expect, type Page } from '@playwright/test'

// "Planner: show Claude's screenshots on a task". The browser's own private folder stands in for the person's folder,
// so Claude's copy is a real file beside theirs; Claude's edit tool puts a screenshot in it as a data URL.
const readFile = (page: Page, name: string) =>
  page.evaluate(async (n) => {
    try {
      const folder = await navigator.storage.getDirectory()
      return await (await (await folder.getFileHandle(n)).getFile()).text()
    } catch {
      return ''
    }
  }, name)

// A 2 by 2 red PNG.
const RED = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEUlEQVR4nGP4z8DwnwGMgRQAH+4D/dJQfRoAAAAASUVORK5CYII='

test("a screenshot Claude puts on a task in its copy shows in Task details after Refresh, and opens full size", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { showDirectoryPicker: () => navigator.storage.getDirectory() })
  })
  await page.goto('./planner/#/planner/settings')
  await page.getByRole('button', { name: 'Use a folder' }).click()
  await expect.poll(() => readFile(page, 'planner.json')).toContain('"version": 1')
  await page.getByRole('button', { name: 'Let Claude edit' }).click()
  await expect.poll(() => readFile(page, 'planner-claude.json')).toContain('"version": 1')

  // Claude adds a task with a before and an after screenshot to its own copy, as its tool's attachImage call would.
  await page.evaluate(async (image) => {
    const folder = await navigator.storage.getDirectory()
    const handle = await folder.getFileHandle('planner-claude.json')
    const data = JSON.parse(await (await handle.getFile()).text())
    const at = '2027-03-05T10:00:00.000Z'
    data.tasks.push({
      id: 'shots', listId: data.lists[0].id, title: 'Fix the menu', done: false, important: false, myDay: null, due: null, remind: null,
      repeat: 'none', notes: '', steps: [], priority: '', focusId: null, createdAt: at, completedAt: null, updatedAt: at,
      attachments: [
        { id: 'i1', kind: 'image', data: image, caption: 'Before the fix', at },
        { id: 'i2', kind: 'image', data: image, caption: 'After the fix', at: '2027-03-05T11:00:00.000Z' },
      ],
    })
    const writable = await handle.createWritable()
    await writable.write(JSON.stringify(data))
    await writable.close()
  }, RED)
  await page.getByRole('button', { name: 'Sync now' }).click()

  await page.goto('./planner/#/planner/list/' + JSON.parse(await readFile(page, 'planner-claude.json')).lists[0].id)
  await page.getByRole('button', { name: 'Fix the menu', exact: true }).click()
  const shots = page.getByRole('region', { name: 'Screenshots' })
  await expect(shots.getByRole('button', { name: /^Show full size: / })).toHaveText(['', ''])
  await expect(shots.getByText('Before the fix')).toBeVisible()
  await expect(shots.getByText('After the fix')).toBeVisible()
  const thumb = shots.getByRole('button', { name: 'Show full size: After the fix' }).locator('img')
  await expect(thumb).toHaveJSProperty('naturalWidth', 2)

  await shots.getByRole('button', { name: 'Show full size: After the fix' }).click()
  const full = page.getByRole('dialog', { name: 'After the fix' })
  await expect(full.getByRole('img', { name: 'After the fix' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(full).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Task details' })).toBeVisible()

  // They are still there when the page loads again and merges Claude's copy in once more.
  // The page's address keeps the task open, so its details show again.
  await page.reload()
  await expect(page.getByRole('region', { name: 'Screenshots' }).getByRole('button', { name: /^Show full size: / })).toHaveCount(2)
})
