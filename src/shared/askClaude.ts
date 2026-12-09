export const CLAUDE_NEW = 'https://claude.ai/new'

export function claudeUrl(prompt: string): string {
  return CLAUDE_NEW + '?q=' + encodeURIComponent(prompt)
}

export function importPrompt(task: string, appUrl: string, formatUrl: string): string {
  return [
    task,
    `Open ${appUrl} in Chrome with Claude in Chrome.`,
    `Read the import format at ${formatUrl}, paste the data into the "Paste to import" box in that format, check the preview, and press Import.`,
    'Do not change anything else in the app.',
  ].join('\n')
}
