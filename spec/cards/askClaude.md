# askClaude.ts

**File:** `src/shared/askClaude.ts`
**Tests:** `tests/askClaude.test.ts`
**Depends on:** none

## Purpose
"Ask Claude" buttons open Claude with a prompt the app has written, for jobs the app cannot do itself,
such as reading the user's email. This file builds that link and the prompts' shared ending.

## Interface
```ts
export const CLAUDE_NEW = 'https://claude.ai/new'

export function claudeUrl(prompt: string): string
export function importPrompt(task: string, appUrl: string, formatUrl: string): string
```

## Rules
- **url**: `claudeUrl(prompt)` is `CLAUDE_NEW + '?q=' + encodeURIComponent(prompt)`. Example: `claudeUrl('a b')` is `'https://claude.ai/new?q=a%20b'`.
- **import-prompt**: `importPrompt(task, appUrl, formatUrl)` gives these lines joined with `\n`:
  1. `task`
  2. `Open ` + `appUrl` + ` in Chrome with Claude in Chrome.`
  3. `Read the import format at ` + `formatUrl` + `, paste the data into the "Paste to import" box in that format, check the preview, and press Import.`
  4. `Do not change anything else in the app.`

## Out of scope
Copying to the clipboard (the button does that), talking to Claude directly.
