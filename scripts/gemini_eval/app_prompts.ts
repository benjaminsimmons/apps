// Bridge for run_eval.py: builds an app's real Gemini prompt, or parses a reply with the app's own parser.
// Usage: node --experimental-strip-types scripts/gemini_eval/app_prompts.ts <prompt|parse> <feature>  (JSON in on stdin, JSON out)
import { readFileSync } from 'node:fs'
import { bookingPrompt, parseBookingReply } from '../../src/trip/emailRead.ts'
import { parseSteps, stepsPrompt } from '../../src/planner/suggest.ts'
import type { Task } from '../../src/planner/types.ts'
import { emptyData } from '../../src/planner/lists.ts'
import { draftPrompt, parseDraftReply } from '../../src/exercise/draft.ts'
import { sampleData } from '../../tests/exercise-fixtures.ts'

const [mode, feature] = process.argv.slice(2).filter((a) => a !== '--')
const input = JSON.parse(readFileSync(0, 'utf8')) as { text: string }

const features: Record<string, { prompt(text: string): string; parse(reply: string): unknown }> = {
  booking: { prompt: (t) => bookingPrompt(t), parse: (r) => parseBookingReply(r) },
  draft: { prompt: (t) => draftPrompt(t, sampleData(), null), parse: (r) => parseDraftReply(r, sampleData()) },
  steps: { prompt: (t) => stepsPrompt({ title: t, notes: '', listId: 'tasks', steps: [], priority: '', focusId: null, due: null } as unknown as Task, emptyData(new Date()), false), parse: (r) => parseSteps(r) },
}
const f = features[feature]
if (!f) throw new Error(`unknown feature ${feature}`)
process.stdout.write(JSON.stringify(mode === 'prompt' ? { prompt: f.prompt(input.text) } : { parsed: f.parse(input.text) }))
