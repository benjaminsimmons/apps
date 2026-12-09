import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4175/',
    trace: 'off',
    // The Google Chrome already on the Mac, so no extra browser download is needed.
    channel: 'chrome',
    acceptDownloads: true,
  },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4175/',
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
