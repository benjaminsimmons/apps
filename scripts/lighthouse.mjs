// Runs Lighthouse against the built app (npm run build first) and fails if any score is below
// its threshold. Uses the Google Chrome already installed. Run: npm run lighthouse
import { spawn } from 'node:child_process'
import lighthouse from 'lighthouse'
import * as chromeLauncher from 'chrome-launcher'

const URL = 'http://localhost:4175/'
const THRESHOLDS = { performance: 90, accessibility: 95, 'best-practices': 90 }

const server = spawn('npx', ['vite', 'preview', '--port', '4175', '--strictPort'], { stdio: 'ignore' })
const stop = () => server.kill()
try {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(URL)).ok) break
    } catch {
      await new Promise((r) => setTimeout(r, 200))
    }
  }
  const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new'] })
  let failed = false
  try {
    const result = await lighthouse(URL, {
      port: chrome.port,
      output: 'json',
      onlyCategories: Object.keys(THRESHOLDS),
      formFactor: 'mobile',
    })
    for (const [id, min] of Object.entries(THRESHOLDS)) {
      const score = Math.round((result.lhr.categories[id].score ?? 0) * 100)
      const ok = score >= min
      failed ||= !ok
      console.log(`${id.padEnd(15)} ${String(score).padStart(3)}  (needs ${min})  ${ok ? 'PASS' : 'FAIL'}`)
    }
    for (const audit of Object.values(result.lhr.audits))
      if (audit.score !== null && audit.score < 0.9 && audit.scoreDisplayMode === 'binary')
        console.log(`  below par: ${audit.id}: ${audit.title}`)
  } finally {
    chrome.kill()
  }
  process.exitCode = failed ? 1 : 0
} finally {
  stop()
}
