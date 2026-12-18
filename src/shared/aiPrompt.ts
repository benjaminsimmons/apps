/** What the person wants the other AI to do. */
export type AiTask = 'import-file' | 'change-data' | 'review-progress' | 'build-screen'

export const AI_TASKS: AiTask[] = ['import-file', 'change-data', 'review-progress', 'build-screen']

/** The button text for each task, in the "Ask an AI" panel. */
export const AI_TASK_LABELS: Record<AiTask, string> = {
  'import-file': 'Make a file to import',
  'change-data': 'Change my data',
  'review-progress': 'Review my progress',
  'build-screen': 'Build a screen of my own',
}

/** One piece of context the person ticked, such as their preferences or the last four weeks of logs. */
export interface ContextPart {
  label: string
  text: string
}

export interface PromptInput {
  /** The app's name as the person sees it, such as `Exercise planner`. */
  appName: string
  task: AiTask
  /** What the person typed; may be blank. */
  request: string
  /** The full address of the app's JSON Schema. */
  schemaUrl: string
  /** The schema itself, when the app has read it; Gemini in the app cannot open the address. Left out or blank for Copy and Open in Claude. */
  schemaText?: string
  context: ContextPart[]
}

const OPENING: Record<AiTask, (appName: string) => string> = {
  'import-file': (appName) => `Write a file for my ${appName} that I can import.`,
  'change-data': (appName) => `Change the data from my ${appName} below, as I ask.`,
  'review-progress': (appName) => `Look at my ${appName} data below and tell me how I am doing.`,
  'build-screen': (appName) => `Build me a screen of my own for my ${appName} data.`,
}

const REPLY: Record<AiTask, string> = {
  'import-file': 'Reply with only a JSON object that fits that schema, with no other text.',
  'change-data': 'Reply with only a JSON object that fits that schema, with no other text. Include every record you change or add, each with every field the schema requires; records you leave out stay as they are.',
  'review-progress': 'Reply in plain words: what went well, what to change, and one thing to do next.',
  'build-screen': 'Build it as one self-contained HTML page that opens a file in that format, chosen by me, and changes nothing in it.',
}

export function buildPrompt(input: PromptInput): string {
  const lines: string[] = [OPENING[input.task](input.appName)]
  const request = input.request.trim()
  if (request !== '') lines.push('What I asked for:', request)
  lines.push('The file format is the JSON Schema at ' + input.schemaUrl + '.')
  const schema = (input.schemaText ?? '').trim()
  if (schema !== '') lines.push('This is that schema:', schema)
  lines.push(REPLY[input.task])
  for (const part of input.context) {
    const text = part.text.trim()
    if (text !== '') lines.push('--- ' + part.label + ' ---', text)
  }
  return lines.join('\n')
}
