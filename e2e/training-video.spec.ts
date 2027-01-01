import { readFileSync } from 'node:fs'
import { test } from '@playwright/test'
import { NO_CAMERA, Player } from './training-video/player.ts'
import { parseScript } from './training-video/script.ts'

const FOLDER = 'e2e/training-video'

test('the Menu planner training video still matches the app: when a name in the app changes, change it in its script too', async ({ page }) => {
  page.setDefaultTimeout(5000)
  await new Player(page, 'http://localhost:4175/', FOLDER, NO_CAMERA).play(parseScript(readFileSync(FOLDER + '/menu-planner.txt', 'utf8')))
})
