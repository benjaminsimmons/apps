# main.tsx

**File:** `src/main.tsx`
**Tests:** none
**Depends on:** `src/App.tsx`, `src/styles.css`

## Purpose
Starts the app in the page.

## Interface
No exports.

## Rules
- **start**: imports `./styles.css`, then finds `document.getElementById('root')` and, when it exists, renders `<StrictMode><App /></StrictMode>` into it with `createRoot` from `react-dom/client`. No non-null assertion.

## Out of scope
Service worker registration (the build adds it).
