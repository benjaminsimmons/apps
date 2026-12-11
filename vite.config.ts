/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// A developer's own Gemini key, from GEMINI_TEST_KEY in the git-ignored .env.local, reaches the
// code only on the local dev server. A build never reads it, so it can never land in a published
// site; tests never get it either. (A VITE_ name would be copied into every build.)
function devKeyDefine(command: string, mode: string): Record<string, string> {
  if (command !== 'serve' || mode === 'test') return {}
  const key = loadEnv(mode, process.cwd(), '').GEMINI_TEST_KEY ?? ''
  return { 'import.meta.env.VITE_GEMINI_TEST_KEY': JSON.stringify(key) }
}

// The service worker and install manifest come from this config, not from a source file.
export default defineConfig(({ command, mode }) => ({
  define: devKeyDefine(command, mode),
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Apps',
        short_name: 'Apps',
        description: 'Free apps that keep your data on your device or in your own storage. First app: Planner.',
        theme_color: '#2f5fb3',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: 'index.html',
        // The test version lives under /test/ on the same site and has its own service worker:
        // the main version's must not answer for it.
        navigateFallbackDenylist: process.env.VITE_EDITION === 'test' ? [] : [/\/test\//],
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
