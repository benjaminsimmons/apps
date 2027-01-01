import { test, expect, type Page } from '@playwright/test'

// Task details as a pop-up, the notes editor and archived areas, on a computer and on a phone.
const COMPUTER = { width: 1280, height: 800 }
const PHONE = { width: 390, height: 844 }

const openPlanner = async (page: Page, view = 'my-day') => {
  await page.goto(`./planner/#/planner/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}
const addTask = async (page: Page, title: string) => {
  await page.getByLabel('Add a task').fill(title)
  await page.getByLabel('Add a task').press('Enter')
  await expect(page.getByRole('button', { name: title, exact: true })).toBeVisible()
}

for (const [name, size] of [['computer', COMPUTER], ['phone', PHONE]] as const) {
  test(`task details pop up with Close always reachable and no field wider than the screen, on a ${name}`, async ({ page }) => {
    await page.setViewportSize(size)
    await openPlanner(page, 'list/tasks')
    await addTask(page, 'Pack for the trip')
    await page.getByRole('button', { name: 'Pack for the trip', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Task details' })
    await expect(dialog).toBeVisible()
    await expect(page.getByRole('button', { name: /^(Expand|Shrink)$/ })).toHaveCount(0)
    await expect(page.getByRole('separator', { name: 'Resize the details panel' })).toHaveCount(0)
    const wide = await page.locator('aside.detail').evaluate((aside) => Array.from(aside.querySelectorAll('input, select, textarea'))
      .filter((e) => (e as HTMLElement).offsetParent !== null)
      .filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1).map((e) => e.id || e.getAttribute('aria-label')))
    expect(wide, 'fields wider than the screen').toEqual([])
    await page.locator('aside.detail').evaluate((aside) => { aside.scrollTop = aside.scrollHeight })
    const close = dialog.getByRole('button', { name: 'Close' })
    await expect(close).toBeInViewport()
    await expect(dialog.getByRole('button', { name: 'Delete task' })).toBeInViewport()
    await close.click()
    await expect(page.locator('aside.detail')).toHaveCount(0)
    await page.getByRole('button', { name: 'Pack for the trip', exact: true }).click()
    await page.keyboard.press('Escape')
    await expect(page.locator('aside.detail')).toHaveCount(0)
  })
  test(`task details take the keyboard when they open, keep Tab inside, and give it back to the task on Escape, on a ${name}`, async ({ page }) => {
    await page.setViewportSize(size)
    await openPlanner(page, 'list/tasks')
    await addTask(page, 'Water the plants')
    await addTask(page, 'Pack for the trip')
    const row = page.getByRole('button', { name: 'Pack for the trip', exact: true })
    await row.click()
    await expect(page.getByRole('dialog', { name: 'Task details' })).toBeVisible()
    const inside = () => page.evaluate(() => document.activeElement?.closest('aside.detail') !== null)
    await expect.poll(inside, { message: 'the keyboard is in the pop-up' }).toBe(true)
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press(key)
        expect(await inside(), `after ${i + 1} presses of ${key}`).toBe(true)
      }
    }
    await page.keyboard.press('Escape')
    await expect(page.locator('aside.detail')).toHaveCount(0)
    await expect(row).toBeFocused()
  })
}

test('Escape pressed the moment a task is opened, before the keyboard has moved, still closes its details', async ({ page }) => {
  await openPlanner(page, 'list/tasks')
  await addTask(page, 'Pack for the trip')
  // The click and the Escape in one go in the page. Between them only the click's own follow-up work runs (a microtask, as
  // before any real key press), never the browser's hashchange, which comes later as a task of its own.
  await page.evaluate(async () => {
    const row = Array.from(document.querySelectorAll<HTMLButtonElement>('button.title')).find((b) => b.textContent === 'Pack for the trip')
    row?.focus()
    row?.click()
    await new Promise<void>((done) => queueMicrotask(done))
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  })
  await expect(page.locator('aside.detail')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Pack for the trip', exact: true })).toBeFocused()
})

test('notes grow with their text and open full screen', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openPlanner(page, 'list/tasks')
  await addTask(page, 'Write the packing list')
  await page.getByRole('button', { name: 'Write the packing list', exact: true }).click()
  const notes = page.locator('#detail-notes')
  const before = (await notes.boundingBox())?.height ?? 0
  await notes.fill(Array.from({ length: 8 }, (_, i) => 'Line ' + (i + 1)).join('\n'))
  const after = (await notes.boundingBox())?.height ?? 0
  expect(after, 'the notes box grew').toBeGreaterThan(before)
  await page.getByRole('button', { name: 'Open notes full screen' }).click()
  const full = page.getByRole('dialog', { name: 'Notes' })
  const box = await full.boundingBox()
  expect(box && Math.round(box.width)).toBe(PHONE.width)
  await page.getByLabel('Notes, full screen').fill(Array.from({ length: 9 }, (_, i) => 'Line ' + (i + 1)).join('\n'))
  await full.getByRole('button', { name: 'Done' }).click()
  await expect(full).toHaveCount(0)
  await expect(notes).toHaveValue(/Line 9$/)
  await expect(page.getByRole('dialog', { name: 'Task details' })).toBeVisible()
})

test('an archived area folds its lists under Archive and hides their tasks from Important until restored', async ({ page }) => {
  await page.setViewportSize(COMPUTER)
  await openPlanner(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await page.getByLabel('New list').fill('Old house')
  await page.getByRole('button', { name: 'Add list' }).click()
  await page.getByRole('link', { name: /^Old house/ }).click()
  await addTask(page, 'Return the keys')
  await page.getByRole('button', { name: 'Important: Return the keys' }).click()
  await openPlanner(page, 'important')
  await expect(page.getByRole('button', { name: 'Return the keys', exact: true })).toBeVisible()
  await openPlanner(page, 'settings')
  await page.getByLabel('New area').fill('Moved out')
  await page.getByRole('button', { name: 'Add area' }).click()
  await page.locator('section[aria-labelledby="areas-title"]').getByLabel('Old house', { exact: true }).selectOption({ label: 'Moved out' })
  await page.getByRole('checkbox', { name: 'Archived: Moved out' }).check()
  const archive = page.locator('nav.sidebar details.archive')
  await expect(archive.locator('summary')).toHaveText('Archive')
  await expect(archive).not.toHaveAttribute('open', '')
  await expect(page.getByRole('link', { name: /^Old house/ })).toBeHidden()
  await openPlanner(page, 'important')
  await expect(page.getByRole('button', { name: 'Return the keys', exact: true })).toHaveCount(0)
  await page.locator('nav.sidebar details.archive summary').click()
  await page.getByRole('link', { name: /^Old house/ }).click()
  await expect(page.getByRole('button', { name: 'Return the keys', exact: true })).toBeVisible()
  await openPlanner(page, 'settings')
  await page.getByRole('checkbox', { name: 'Archived: Moved out' }).uncheck()
  await expect(page.locator('nav.sidebar details.archive')).toHaveCount(0)
  await openPlanner(page, 'important')
  await expect(page.getByRole('button', { name: 'Return the keys', exact: true })).toBeVisible()
})
