# planner useSprintMode.ts

**File:** `src/planner/useSprintMode.ts`
**Tests:** `tests/planner-useSprintMode.test.tsx`
**Depends on:** none

## Purpose
Whether sprint planning mode is on, kept on this device only (a way of looking, not part of the
person's tasks, so it is not saved in their file) ("Have a sprint planning mode").

## Interface
```ts
export function useSprintMode(): [boolean, (on: boolean) => void]
```

## Rules
- **kept-on-device**: it starts as `localStorage.getItem('planner-sprint-mode') === '1'`, read once with `useState(() => ...)`. Setting it true writes `'1'` to that key; setting it false removes the key. Either way the state changes too.

## Out of scope
Syncing between open tabs.
