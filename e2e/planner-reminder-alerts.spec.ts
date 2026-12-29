import { test, expect } from '@playwright/test'

// "Planner: reminders that alert you by themselves": while Planner is open. All tasks are made up.
test('on a phone, a reminder shows over the page when its time comes, and opens its task', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.clock.install({ time: new Date(2027, 2, 3, 9, 58) })
  await page.goto('./#/planner/list/tasks')
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await page.getByLabel('Add a task').fill('Ring the plumber today 10am')
  await page.getByLabel('Add a task').press('Enter')
  await expect(page.getByRole('button', { name: 'Ring the plumber', exact: true })).toBeVisible()
  await page.goto('./#/planner/settings')
  await expect(page.locator('.reminder-alerts')).toHaveCount(0)
  await page.clock.runFor(130_000)
  const alert = page.locator('.reminder-alerts')
  await expect(alert).toContainText('10:00 Ring the plumber')
  await page.screenshot({ path: 'test-results/planner-reminder.png' })
  await alert.getByRole('button', { name: 'Open: Ring the plumber' }).click()
  await expect(alert).toHaveCount(0)
  await expect(page.getByLabel('Reminder', { exact: true })).toHaveValue('2027-03-03T10:00')
  await expect(page.getByRole('button', { name: 'Add to Google Calendar' })).toBeVisible()
  await page.screenshot({ path: 'test-results/planner-reminder-task.png' })
})
