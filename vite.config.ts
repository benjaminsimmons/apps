/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'
import { rolldown } from 'rolldown'
import { appStartPage, manifestName } from './scripts/app-pages.ts'
import { APP_NAMES } from './src/shared/appAddress.ts'

// A developer's own Gemini key, from GEMINI_TEST_KEY in the git-ignored .env.local, reaches the
// code only on the local dev server. A build never reads it, so it can never land in a published
// site; tests never get it either. (A VITE_ name would be copied into every build.)
function devKeyDefine(command: string, mode: string): Record<string, string> {
  if (command !== 'serve' || mode === 'test') return {}
  const key = loadEnv(mode, process.cwd(), '').GEMINI_TEST_KEY ?? ''
  return { 'import.meta.env.VITE_GEMINI_TEST_KEY': JSON.stringify(key) }
}

function git(args: string): string {
  try {
    return execSync('git ' + args, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return ''
  }
}

// The version line at the foot of every page: the number of commits on the branch and the short
// commit id, and when the site was built. Left out on tests, so they can set their own.
function versionDefine(mode: string): Record<string, string> {
  if (mode === 'test') return {}
  const count = git('rev-list --count HEAD')
  const hash = git('rev-parse --short HEAD')
  return {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(count !== '' && hash !== '' ? count + ' (' + hash + ')' : ''),
    'import.meta.env.VITE_BUILT_AT': JSON.stringify(new Date().toISOString()),
  }
}

// Each app installs on its own, from its own address (/apps/menu/): a browser takes everything below an installed app's
// address as that app, so apps that shared one address could not be installed side by side. Each gets a start page and an
// install file as the site is built. The app list's address holds all the others, so it is not offered as an app. The
// test version installs apart from the main one, with (test) in its name.
const TEST = process.env.VITE_EDITION === 'test'
const DESCRIPTIONS: Record<string, string> = {
  planner: 'Tasks, lists and repeating jobs, kept on your device or in your own storage.',
  builder: 'Build software with AI agents from your Planner tasks: start work, approve builds, plan sprints and release.',
  trip: 'Plan a trip day by day and keep its bookings together.',
  menu: "Plan the week's meals and get the shopping list by shop and aisle.",
  exercise: 'Plan your exercise week, log what you did and see your progress.',
  retirement: 'Work out what to earn to retire when you want to, and compare scenarios.',
}
const APPS_DESCRIPTION = 'Free apps that keep your data on your device or in your own storage: Planner, App Builder, Trip planner, Menu planner, Exercise planner and Retirement planner.'
const shownName = (name: string) => name + (TEST ? ' (test)' : '')

function installFile(app: string, name: string, description: string) {
  const icon = app === '' ? 'icon' : 'icons/' + app
  const address = app === '' ? './' : './' + app + '/'
  return {
    id: (TEST ? 'apps-test' : 'apps') + (app === '' ? '' : '-' + app),
    name: shownName(name),
    short_name: shownName(name),
    description,
    theme_color: '#2f5fb3',
    background_color: '#ffffff',
    display: app === '' ? 'browser' as const : 'standalone' as const,
    start_url: address,
    scope: address,
    icons: [
      { src: icon + '-192.png', sizes: '192x192', type: 'image/png' },
      { src: icon + '-512.png', sizes: '512x512', type: 'image/png' },
      { src: icon + '-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}

function appPages(): Plugin {
  return {
    name: 'app-pages',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const start = bundle['index.html']
        if (start?.type !== 'asset') throw new Error('No start page to make the apps\' own from')
        for (const [app, name] of Object.entries(APP_NAMES)) {
          const description = DESCRIPTIONS[app]
          this.emitFile({ type: 'asset', fileName: manifestName(app), source: JSON.stringify(installFile(app, name, description), null, 2) })
          this.emitFile({ type: 'asset', fileName: app + '/index.html', source: appStartPage(String(start.source), app, { name: shownName(name), description }) })
        }
      },
    },
  }
}

// Claude's Planner edit tool, built from scripts/planner_edit.ts into one file that runs on plain Node,
// and served beside the site as claude/planner-edit.mjs with its skill (public/claude/SKILL.md), so the
// page for AI assistants always offers the tool for the version being run.
function claudeTool(): Plugin {
  return {
    name: 'claude-tool',
    async generateBundle() {
      const bundle = await rolldown({ input: 'scripts/planner_edit.ts', platform: 'node' })
      const { output } = await bundle.generate({ format: 'esm' })
      await bundle.close()
      this.emitFile({ type: 'asset', fileName: 'claude/planner-edit.mjs', source: output[0].code })
    },
  }
}

// The service worker and install manifest come from this config, not from a source file.
export default defineConfig(({ command, mode }) => ({
  define: { ...devKeyDefine(command, mode), ...versionDefine(mode) },
  base: './',
  // One React, whatever a worktree's node_modules is: a worktree may link its node_modules to the main checkout's
  // ("Apps: browser tests in worktrees build two copies of React"), and two copies stop the app starting.
  resolve: { dedupe: ['react', 'react-dom'] },
  plugins: [
    react(),
    tailwindcss(),
    claudeTool(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'icons/*.png'],
      manifest: installFile('', 'Apps', APPS_DESCRIPTION),
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: 'index.html',
        // The test version lives under /test/ on the same site and has its own service worker:
        // the main version's must not answer for it.
        // An app's own address has its own start page, which is kept too: the app list's must not answer for it.
        navigateFallbackDenylist: [new RegExp('/(' + Object.keys(APP_NAMES).join('|') + ')(/|$)'), ...(TEST ? [] : [/\/test\//])],
      },
    }),
    appPages(),
  ],
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    environment: 'node',
    testTimeout: 10_000,
    setupFiles: ['tests/setup.ts'],
  },
}))
