import { test, expect } from '@playwright/test'

// "Tidy up the settings page with a menu for different sections" and "Make settings a consistent ui"
test('the section menu on Settings jumps to each section, and the page stays on Settings', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 700 })
  await page.goto('./#/planner/settings')
  const menu = page.getByRole('navigation', { name: 'Settings sections' })
  await expect(menu.getByRole('button')).toHaveText(['Where your tasks are saved', 'Coding with AI', 'Planning extras', 'Custom fields', 'Task layouts', 'Code links', 'Ordering', 'AI helper'])
  await menu.getByRole('button', { name: 'AI helper' }).click()
  const heading = page.getByRole('heading', { level: 2, name: 'AI helper (optional)' })
  await expect(heading).toBeFocused()
  await expect(heading).toBeInViewport()
  await expect(page).toHaveURL(/#\/planner\/settings$/)
  await menu.getByRole('button', { name: 'Task layouts' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Task layouts' })).toBeFocused()
})
