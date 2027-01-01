import { test, expect } from '@playwright/test'
import { addAgentTask, useFolder } from './planner-agent-helpers.ts'

// "Planner: notify me when something new is waiting for me, while Planner is open".
// The browser's notifications are stood in for, so the test reads what Planner showed.
test('Ben switches notifications on, and a plan Claude sends shows a notification after Refresh', async ({ page }) => {
  await page.addInitScript(() => {
    const shown: { title: string, body: string }[] = []
    Object.assign(window, { shownNotices: shown })
    class StandIn {
      static permission: NotificationPermission = 'default'
      static requestPermission(): Promise<NotificationPermission> { StandIn.permission = 'granted'; return Promise.resolve('granted') }
      onshow: (() => void) | null = null
      constructor(title: string, options: NotificationOptions = {}) { shown.push({ title, body: options.body ?? '' }); setTimeout(() => this.onshow?.(), 0) }
    }
    Object.assign(window, { Notification: StandIn })
  })
  await useFolder(page)
  await page.goto('./builder/#/builder/waiting')
  await page.getByRole('button', { name: 'Notify me when something new is waiting' }).click()
  await expect(page.getByText('You are notified here when something new is waiting, while Planner or App Builder is open.')).toBeVisible()

  await addAgentTask(page, 'planner-claude.json', { id: 'n', title: 'Plan the fence', waiting: 'plan' })
  await page.getByRole('button', { name: 'Sync now' }).click()
  await expect(page.getByRole('heading', { name: 'Plans to approve (1)' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as unknown as { shownNotices: unknown[] }).shownNotices))
    .toEqual([{ title: 'Waiting for you in App Builder', body: 'Plan to approve: Plan the fence' }])

  await page.getByRole('button', { name: 'Send a test notification' }).click()
  await expect(page.getByText(/^The browser showed the test notification\./)).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as unknown as { shownNotices: { title: string }[] }).shownNotices.map((n) => n.title)))
    .toEqual(['Waiting for you in App Builder', 'Test notification'])
})
