# shared aiAnswer.ts

**File:** `src/shared/aiAnswer.ts`
**Tests:** `tests/shared-aiAnswer.test.ts`
**Depends on:** `src/shared/aiPrompt.ts`

## Purpose
Checks what Gemini answered in the "Ask an AI" panel, so the panel can offer it as a file, a web page or plain words
instead of showing raw text ("Apps: the Ask an AI panel opens Gemini's answer in a new page, as a file or a checked web page, not as text on the page").
Also names the downloaded file, and wraps a web page so it opens boxed in: in a sandboxed frame with no network.

## Interface
```ts
import type { AiTask } from './aiPrompt.ts'

export type AiAnswer =
  | { kind: 'file'; text: string }
  | { kind: 'page'; html: string }
  | { kind: 'words'; text: string }
  | { kind: 'unreadable'; message: string; text?: string }

export const NOT_A_FILE = "Gemini's answer was not a file the app can read. Open it to see what Gemini said, or try asking again."
export const NOT_A_PAGE = "Gemini's answer was not a web page the app can open. Open it to see what Gemini said, or try asking again."
export const EMPTY_ANSWER = 'Gemini gave an empty answer. Try asking again.'
/** The largest web page, in characters, the panel opens or saves. */
export const PAGE_MAX = 200000
/** The content security policy a boxed page runs under: inline code and pictures in the page only, and no network. */
export const PAGE_POLICY: string

/** The reply with every line that starts with three backticks (a code fence) left out, trimmed. */
export function stripFences(reply: string): string
/** True when `parse` reads the text without throwing. */
export function canParse(parse: (text: string) => unknown): (text: string) => boolean
export function readAnswer(task: AiTask, reply: string, isFile: (text: string) => boolean): AiAnswer
/** `menu-gemini-2027-01-03.json` for `Menu planner`: the app name's first word in lower case. */
export function answerFileName(appName: string, today: string): string
/** A whole web page that shows `html` inside a sandboxed frame, under `PAGE_POLICY`. */
export function boxedPage(html: string): string
```

## Rules
- **fences**: `stripFences` drops every line whose trimmed start is three backticks, joins the rest with `'\n'` and trims.
- **can-parse**: `canParse(parse)` gives a function that is true when `parse(text)` returns and false when it throws.
- **file**: for `import-file` and `change-data`, the text is `stripFences(reply)`: `{ kind: 'file', text }` when `isFile(text)`, otherwise `{ kind: 'unreadable', message: NOT_A_FILE, text }`, or `{ kind: 'unreadable', message: NOT_A_FILE }` with no `text` when the text is `''`, so what Gemini said can still be opened.
- **page**: for `build-screen`, the html is `stripFences(reply)`. It is a whole page when, ignoring case, it starts with `<!doctype html` or `<html` and contains `</html>`,
  and it is at most `PAGE_MAX` characters long: then `{ kind: 'page', html }`, otherwise `{ kind: 'unreadable', message: NOT_A_PAGE, text: html }`, with no `text` when the html is `''`.
- **words**: for `review-progress`, `{ kind: 'words', text: reply.trim() }`, or `{ kind: 'unreadable', message: EMPTY_ANSWER }` when that is `''`.
- **file-name**: `answerFileName` is the first word of `appName` (split on spaces) in lower case, `-gemini-`, `today`, `.json`.
- **policy**: `PAGE_POLICY` is exactly as in the Shape. It has `default-src 'none'`, so the page cannot reach the network.
- **boxed**: `boxedPage(html)` is exactly the page in the Shape: its own `<meta http-equiv="Content-Security-Policy">` with `PAGE_POLICY`, and an `<iframe>` whose `sandbox` is
  `allow-scripts allow-forms allow-modals allow-downloads` (never `allow-same-origin`, so the page cannot read the app's data) and whose `srcdoc` is `html` with `&` written `&amp;` and `"` written `&quot;`.
  A frame written with `srcdoc` takes on the outer page's content security policy.

## Shape
The whole file, exactly:
```ts
import type { AiTask } from './aiPrompt.ts'

export type AiAnswer =
  | { kind: 'file'; text: string }
  | { kind: 'page'; html: string }
  | { kind: 'words'; text: string }
  | { kind: 'unreadable'; message: string; text?: string }

export const NOT_A_FILE = "Gemini's answer was not a file the app can read. Open it to see what Gemini said, or try asking again."
export const NOT_A_PAGE = "Gemini's answer was not a web page the app can open. Open it to see what Gemini said, or try asking again."
export const EMPTY_ANSWER = 'Gemini gave an empty answer. Try asking again.'
/** The largest web page, in characters, the panel opens or saves. */
export const PAGE_MAX = 200000
/** The content security policy a boxed page runs under: inline code and pictures in the page only, and no network. */
export const PAGE_POLICY = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; frame-src 'self' data: blob:"

/** The reply with every line that starts with three backticks (a code fence) left out, trimmed. */
export function stripFences(reply: string): string {
  return reply.split('\n').filter((line) => !line.trim().startsWith('```')).join('\n').trim()
}

/** True when `parse` reads the text without throwing. */
export function canParse(parse: (text: string) => unknown): (text: string) => boolean {
  return (text) => {
    try {
      parse(text)
      return true
    } catch {
      return false
    }
  }
}

export function readAnswer(task: AiTask, reply: string, isFile: (text: string) => boolean): AiAnswer {
  if (task === 'review-progress') {
    const text = reply.trim()
    return text === '' ? { kind: 'unreadable', message: EMPTY_ANSWER } : { kind: 'words', text }
  }
  const text = stripFences(reply)
  if (task === 'build-screen') {
    const lower = text.toLowerCase()
    const whole = (lower.startsWith('<!doctype html') || lower.startsWith('<html')) && lower.includes('</html>')
    if (whole && text.length <= PAGE_MAX) return { kind: 'page', html: text }
    return text === '' ? { kind: 'unreadable', message: NOT_A_PAGE } : { kind: 'unreadable', message: NOT_A_PAGE, text }
  }
  if (isFile(text)) return { kind: 'file', text }
  return text === '' ? { kind: 'unreadable', message: NOT_A_FILE } : { kind: 'unreadable', message: NOT_A_FILE, text }
}

/** `menu-gemini-2027-01-03.json` for `Menu planner`: the app name's first word in lower case. */
export function answerFileName(appName: string, today: string): string {
  return appName.split(' ')[0].toLowerCase() + '-gemini-' + today + '.json'
}

/** A whole web page that shows `html` inside a sandboxed frame, under `PAGE_POLICY`. */
export function boxedPage(html: string): string {
  const doc = html.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta http-equiv="Content-Security-Policy" content="' + PAGE_POLICY + '">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    "<title>Gemini's page</title>",
    '<style>html, body, iframe { margin: 0; border: 0; width: 100%; height: 100%; display: block; }</style>',
    '</head>',
    '<body>',
    '<iframe title="Gemini\'s page" sandbox="allow-scripts allow-forms allow-modals allow-downloads" srcdoc="' + doc + '"></iframe>',
    '</body>',
    '</html>',
  ].join('\n')
}
```

## Out of scope
Showing the links and buttons (`./AskAiPanel.tsx`), applying a file (each app's actions), saving a page (`./savedPages.ts`).
