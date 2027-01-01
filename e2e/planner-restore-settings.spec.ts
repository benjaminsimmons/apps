import { test, expect } from '@playwright/test'

// "Planner: restoring a backup leaves out its settings if you have changed any setting"
test('restoring a backup brings back its settings even after a setting was changed here', async ({ page }) => {
  await page.goto('./planner/#/planner/settings')
  const extras = page.getByLabel('Show areas, priorities and Focus plans')
  await extras.check()
  await page.goto('./planner/#/planner/transfer')
  const [backup] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download backup' }).click()])
  const path = await backup.path()

  // Changed here after the backup was made.
  await page.goto('./planner/#/planner/settings')
  await extras.uncheck()
  await expect(extras).not.toBeChecked()

  await page.goto('./planner/#/planner/transfer')
  await page.getByLabel('Choose a backup file').setInputFiles(path)
  await page.goto('./planner/#/planner/settings')
  await expect(extras).toBeChecked()
})
