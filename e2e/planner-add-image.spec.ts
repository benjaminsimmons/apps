import { test, expect, type Page } from '@playwright/test'

// "Planner: an Add image button in Task details that shrinks the image to fit".
// The page draws a big, busy picture and saves it as a PNG far over 80 KB; the test chooses it as a file, as a person would on a computer.
const bigPicture = (page: Page) => page.evaluate(async () => {
  const canvas = document.createElement('canvas')
  canvas.width = 2000
  canvas.height = 1200
  const context = canvas.getContext('2d')
  if (context === null) throw new Error('This browser has no canvas')
  // Coloured 4-pixel squares from a fixed seed, so the picture is the same on every run.
  let seed = 7
  const next = () => { seed = (seed * 48271) % 2147483647; return seed % 256 }
  for (let y = 0; y < 1200; y += 4) {
    for (let x = 0; x < 2000; x += 4) {
      context.fillStyle = `rgb(${next()}, ${next()}, ${next()})`
      context.fillRect(x, y, 4, 4)
    }
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (blob === null) throw new Error('The picture could not be saved')
  const url = await new Promise<string>((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(blob)
  })
  return url.slice(url.indexOf(',') + 1)
})

test('a big picture chosen with Add image is made to fit 80 KB, added with its caption, and shows on the task', async ({ page }) => {
  await page.goto('./planner/#/planner/list/tasks')
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await page.getByLabel('Add a task').fill('Fix the menu')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Fix the menu', exact: true }).click()
  const details = page.getByRole('dialog', { name: 'Task details' })
  await expect(details).toBeVisible()

  const png = Buffer.from(await bigPicture(page), 'base64')
  expect(png.length).toBeGreaterThan(80 * 1024)
  await details.getByLabel('Add image').setInputFiles({ name: 'menu.png', mimeType: 'image/png', buffer: png })
  const form = details.getByRole('form', { name: 'New image' })
  await expect(form.getByRole('img', { name: 'The chosen image' })).toBeVisible()
  await form.getByLabel('Caption (optional)').fill('Menu before the fix')
  await form.getByRole('button', { name: 'Add to task' }).click()
  await expect(form).toHaveCount(0)

  const shots = details.getByRole('region', { name: 'Screenshots' })
  await expect(shots.getByText('Menu before the fix')).toBeVisible()
  const thumb = shots.getByRole('button', { name: 'Show full size: Menu before the fix' }).locator('img')
  const src = (await thumb.getAttribute('src')) ?? ''
  expect(src.startsWith('data:image/jpeg;base64,')).toBe(true)
  expect(src.length).toBeLessThanOrEqual(80 * 1024)
  await expect.poll(() => thumb.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  expect(await thumb.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeLessThanOrEqual(1600)

  // It was saved with the task: it is still there after the page loads again, which keeps the task open.
  await page.reload()
  await expect(page.getByRole('region', { name: 'Screenshots' }).getByRole('button', { name: 'Show full size: Menu before the fix' })).toBeVisible()
})

// Round 2: Ben asked for a Remove button that asks first, and a removal that stays after Refresh.
test('Remove asks first, Keep it leaves the image, and Yes, remove it takes it off for good', async ({ page }) => {
  await page.goto('./planner/#/planner/list/tasks')
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await page.getByLabel('Add a task').fill('Fix the menu')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Fix the menu', exact: true }).click()
  const details = page.getByRole('dialog', { name: 'Task details' })
  const png = Buffer.from(await bigPicture(page), 'base64')
  for (const caption of ['Menu before', 'Menu after']) {
    await details.getByLabel('Add image').setInputFiles({ name: 'menu.png', mimeType: 'image/png', buffer: png })
    await details.getByLabel('Caption (optional)').fill(caption)
    await details.getByRole('button', { name: 'Add to task' }).click()
    await expect(details.getByRole('form', { name: 'New image' })).toHaveCount(0)
  }
  const shots = details.getByRole('region', { name: 'Screenshots' })
  await shots.getByRole('button', { name: 'Remove: Menu before' }).click()
  await expect(shots.getByText('Remove this image from the task? This cannot be undone.')).toBeVisible()
  await shots.getByRole('button', { name: 'Keep it' }).click()
  await expect(shots.getByRole('button', { name: 'Show full size: Menu before' })).toBeVisible()

  await shots.getByRole('button', { name: 'Remove: Menu before' }).click()
  await shots.getByRole('button', { name: 'Yes, remove it' }).click()
  await expect(shots.getByRole('button', { name: 'Show full size: Menu before' })).toHaveCount(0)
  await expect(shots.getByRole('button', { name: 'Show full size: Menu after' })).toBeVisible()
  await expect(details).toBeVisible()

  // It was saved: after the page loads again only the other image is there.
  await page.reload()
  const again = page.getByRole('region', { name: 'Screenshots' })
  await expect(again.getByRole('button', { name: 'Show full size: Menu after' })).toBeVisible()
  await expect(again.getByRole('button', { name: /^Show full size/ })).toHaveCount(1)
})
