# shared aiPrompt.ts

**File:** `src/shared/aiPrompt.ts`
**Tests:** `tests/shared-aiPrompt.test.ts`
**Depends on:** none

## Purpose
Writes the prompt every app gives another AI (Claude, Gemini, anything else): what to do, what the person asked,
where the file format is, the context the person chose to share, and how to reply. One builder, so Gemini in the app,
Copy and Open in Claude all send the same words (#321 (Apps: write and improve prompts for other AI, with the app's own context)).

## Interface
```ts
/** What the person wants the other AI to do. */
export type AiTask = 'import-file' | 'change-data' | 'review-progress' | 'build-screen'

export const AI_TASKS: AiTask[]

/** The button text for each task, in the "Ask an AI" panel. */
export const AI_TASK_LABELS: Record<AiTask, string>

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

export function buildPrompt(input: PromptInput): string
```

## Rules
- **tasks**: `AI_TASKS` is `['import-file', 'change-data', 'review-progress', 'build-screen']`. `AI_TASK_LABELS` is `import-file` `Make a file to import`, `change-data` `Change my data`, `review-progress` `Review my progress`, `build-screen` `Build a screen of my own`.
- **opening**: the first line depends on the task, with `appName` as given: `import-file` `Write a file for my ` + appName + ` that I can import.`; `change-data` `Change the data from my ` + appName + ` below, as I ask.`; `review-progress` `Look at my ` + appName + ` data below and tell me how I am doing.`; `build-screen` `Build me a screen of my own for my ` + appName + ` data.`
- **request**: when `request.trim()` is not empty, the next two lines are `What I asked for:` and `request.trim()`. When it is empty, both lines are left out.
- **format**: then the line `The file format is the JSON Schema at ` + schemaUrl + `.` When `schemaText` is given and `schemaText.trim()` is not empty, the next two lines are `This is that schema:` and `schemaText.trim()` ("Apps: Ask an AI gives Gemini the file format itself, not only its web address").
- **reply**: then one line that depends on the task: `import-file` `Reply with only a JSON object that fits that schema, with no other text.`; `change-data` `Reply with only a JSON object that fits that schema, with no other text. Include every record you change or add, each with every field the schema requires; records you leave out stay as they are.`; `review-progress` `Reply in plain words: what went well, what to change, and one thing to do next.`; `build-screen` `Build it as one self-contained HTML page that opens a file in that format, chosen by me, and changes nothing in it.`
- **context**: then, for each part whose `text.trim()` is not empty, in the order given, a line `--- ` + label + ` ---` and then `text.trim()`. Parts with blank text are left out.
- **joined**: the lines are joined with `\n`, with no blank lines and no line break at the end.

## Shape
```ts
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
```

## Out of scope
Gathering the context (each app does that), the panel, calling Gemini, copying, opening Claude.
