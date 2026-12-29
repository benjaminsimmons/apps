/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'
import { rolldown } from 'rolldown'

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

// Each app installs as its own icon (#277 (Apps: polish installing as an app (names, install help, each app
// installable on its own))): one manifest per app beside the app list's own, which the page points at while that
// app is open (src/shared/install.ts). The test version installs apart from the main one, with (test) in its name.
const TEST = process.env.VITE_EDITION === 'test'
const INSTALL_APPS: Record<string, { name: string; description: string }> = {
  planner: { name: 'Planner', description: 'Tasks, lists and repeating jobs, kept on your device or in your own storage.' },
  builder: { name: 'App Builder', description: 'Build software with AI agents from your Planner tasks: start work, approve builds, plan sprints and release.' },
  trip: { name: 'Trip planner', description: 'Plan a trip day by day and keep its bookings together.' },
  menu: { name: 'Menu planner', description: "Plan the week's meals and get the shopping list by shop and aisle." },
  exercise: { name: 'Exercise planner', description: 'Plan your exercise week, log what you did and see your progress.' },
  retirement: { name: 'Retirement planner', description: 'Work out what to earn to retire when you want to, and compare scenarios.' },
}
const APPS_DESCRIPTION = 'Free apps that keep your data on your device or in your own storage: Planner, App Builder, Trip planner, Menu planner, Exercise planner and Retirement planner.'

function manifestFor(id: string, name: string, description: string, startUrl: string, icon: string) {
  return {
    id: (TEST ? 'apps-test' : 'apps') + (id === '' ? '' : '-' + id),
    name: name + (TEST ? ' (test)' : ''),
    short_name: name + (TEST ? ' (test)' : ''),
    description,
    theme_color: '#2f5fb3',
    background_color: '#ffffff',
    display: 'standalone' as const,
    start_url: startUrl,
    scope: './',
    icons: [
      { src: icon + '-192.png', sizes: '192x192', type: 'image/png' },
      { src: icon + '-512.png', sizes: '512x512', type: 'image/png' },
      { src: icon + '-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}

function appManifests(): Plugin {
  return {
    name: 'app-manifests',
    generateBundle() {
      for (const [app, { name, description }] of Object.entries(INSTALL_APPS)) {
        const manifest = manifestFor(app, name, description, './#/' + app, 'icons/' + app)
        this.emitFile({ type: 'asset', fileName: 'manifest-' + app + '.webmanifest', source: JSON.stringify(manifest, null, 2) })
      }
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
    appManifests(),
    claudeTool(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'icons/*.png'],
      manifest: manifestFor('', 'Apps', APPS_DESCRIPTION, './', 'icon'),
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: 'index.html',
        // The test version lives under /test/ on the same site and has its own service worker:
        // the main version's must not answer for it.
        navigateFallbackDenylist: TEST ? [] : [/\/test\//],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    environment: 'node',
    testTimeout: 10_000,
    setupFiles: ['tests/setup.ts'],
  },
}))
