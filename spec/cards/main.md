# main.tsx

**File:** `src/main.tsx`
**Tests:** none
**Depends on:** `src/App.tsx`, `src/styles.css`, `src/shared/pwaUpdate.ts`

## Purpose
Starts the app in the page, and registers the service worker so a new version is announced rather than
switched to silently (#277 (Apps: polish installing as an app (names, install help, each app installable on its own))).

## Interface
No exports.

## Rules
- **start**: imports `./styles.css`, calls `startUpdates(registerSW)` (with `registerSW` from `virtual:pwa-register`), then finds `document.getElementById('root')` and, when it exists, renders `<App />` into it with `createRoot` from `react-dom/client`. No non-null assertion.

## Shape
The whole file, exactly:
```tsx
import './styles.css'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App.tsx'
import { startUpdates } from './shared/pwaUpdate.ts'

startUpdates(registerSW)

const rootElement = document.getElementById('root')
if (rootElement) {
  createRoot(rootElement).render(<App />)
}
```

## Out of scope
How the service worker is built (`vite.config.ts`).
