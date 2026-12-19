import { test, expect, type Page } from '@playwright/test'

// A custom repeat set in a task's details, and title boxes that grow with their text.
const openList = async (page: Page) => {
  await page.goto('./#/planner/list/tasks')
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}
const addTask = async (page: Page, title: string) => {
  await page.getByLabel('Add a task').fill(title)
  await page.getByLabel('Add a task').press('Enter')
  await expect(page.getByRole('button', { name: title, exact: true })).toBeVisible()
}

test('a task can repeat every 2 weeks on Monday, Wednesday and Friday, and the next one has the right date', async ({ page }) => {
  await openList(page)
  await addTask(page, 'Swim')
  await page.getByRole('button', { name: 'Swim', exact: true }).click()
  // 5 March 2027 is a Friday, so the next is Monday 15 March.
  await page.getByLabel('Due date').fill('2027-03-05')
  await page.locator('#detail-repeat').selectOption('custom')
  await page.getByLabel('Repeat every').fill('2')
  for (const day of ['Monday', 'Wednesday', 'Friday']) await page.getByLabel(day, { exact: true }).check()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('.task .repeat')).toHaveText('Every 2 weeks on Mon, Wed, Fri')
  await page.getByLabel('Complete: Swim').first().click()
  const open = page.locator('.task:not(.done)')
  await expect(open.locator('.due')).toHaveText('15 Mar 2027')
  await page.reload()
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await expect(open.locator('.due')).toHaveText('15 Mar 2027')
  await expect(open.locator('.repeat')).toHaveText('Every 2 weeks on Mon, Wed, Fri')
})

for (const [name, size] of [['a computer', { width: 1280, height: 800 }], ['an iPhone', { width: 390, height: 844 }]] as const) {
  test(`on ${name}, a long title makes its box taller, and Enter still adds the task`, async ({ page }) => {
    await page.setViewportSize(size)
    await openList(page)
    const long = 'Ring the plumber about the kitchen tap, the bathroom shower and the hot water, and ask for one price for all three jobs done on the same day'
    const add = page.getByLabel('Add a task')
    const before = (await add.boundingBox())?.height ?? 0
    await add.fill(long + long.slice(0, 50))
    await expect.poll(async () => (await add.boundingBox())?.height ?? 0).toBeGreaterThan(before + 10)
    await add.fill(long)
    await add.press('Enter')
    await expect(add).toHaveValue('')
    await page.getByRole('button', { name: long, exact: true }).click()
    const title = page.getByLabel('Title', { exact: true })
    await expect(title).toHaveValue(long)
    const fits = await title.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)
    expect(fits, 'the whole title shows').toBe(true)
  })
}
