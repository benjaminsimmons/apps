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
