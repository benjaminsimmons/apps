import { test, expect } from '@playwright/test'

// "Planner: type a date and time in words when adding a task" and "Planner: add tasks by speaking". All tasks are made up.
test('on a phone, a task typed or spoken with its day gets that due date, and the box takes the whole row', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.clock.setFixedTime(new Date(2027, 2, 3, 10, 0)) // a Wednesday
  await page.addInitScript(() => {
    class Fake {
      onresult: ((e: object) => void) | null = null
      onend: (() => void) | null = null
      start() { setTimeout(() => { this.onresult?.({ results: [[{ transcript: 'water the plants every Monday next task ring the plumber tomorrow at 9am' }]] }); this.onend?.() }, 50) }
      stop() { this.onend?.() }
    }
    Object.assign(window, { SpeechRecognition: Fake })
  })
  await page.goto('./planner/#/planner/list/tasks')
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  const box = page.getByLabel('Add a task')
  expect((await box.boundingBox())!.width).toBeGreaterThan(320)
  await box.fill('Call the dentist about the appointment Friday 3pm')
  await expect(page.locator('.add-read')).toContainText('Due Fri 5 Mar 2027, reminder 15:00')
  await page.screenshot({ path: 'test-results/planner-add-words.png' })
  await box.press('Enter')
  const row = (name: string) => page.locator('.task').filter({ has: page.getByRole('button', { name, exact: true }) })
  await expect(row('Call the dentist about the appointment').locator('.due')).toHaveText('5 Mar 2027')
  await page.getByRole('button', { name: 'Speak tasks' }).click()
  await expect(page.getByLabel('Task 2 heard')).toHaveValue('Ring the plumber tomorrow at 9am')
  await page.getByRole('button', { name: 'Add these 2 tasks' }).scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'test-results/planner-speak-tasks.png' })
  await page.getByRole('button', { name: 'Add these 2 tasks' }).click()
  await expect(row('Water the plants').locator('.due')).toHaveText('8 Mar 2027')
  await expect(row('Water the plants').locator('.repeat')).toBeVisible()
  await expect(row('Ring the plumber').locator('.due')).toHaveText('Tomorrow')
  await page.reload()
  await expect(page.locator('.task')).toHaveCount(3)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
