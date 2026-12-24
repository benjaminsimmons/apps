# planner buildReview.ts

**File:** `src/planner/buildReview.ts`
**Tests:** `tests/planner-buildReview.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/documentBlocks.ts`, `src/planner/decisions.ts`, `src/planner/workText.ts`

## Purpose
Reads a build review's short structure, the tester's walkthrough and the latest checks, for the review page and Waiting for you ("Planner: build reviews open as a short, structured page").

## Interface
```ts
import type { Task } from './types.ts'
import type { WorkCheck, WorkDocument } from './workTypes.ts'
import type { BlockLine } from './documentBlocks.ts'
export interface ReviewParts { summary: string; suggests: 'approve' | 'send back' | null; points: BlockLine[]; built: string[] }
export interface TryIt { open: string[]; steps: string[]; see: string[] }
export function reviewParts(body: string): ReviewParts | null
export function tryIt(body: string): TryIt
export function currentWalkthrough(task: Task): WorkDocument | undefined
export function latestChecks(task: Task): WorkCheck[]
export function checksText(checks: WorkCheck[]): string
export function testBuild(task: Task): string | undefined
```

## Rules
- **parts**: the review's parts are the lines under the headings `Summary`, `Recommendation`, `Check before you answer` and `What was built`, any heading level and letter case, list markers taken off. The runner asks for these names (`REVIEW_PARTS` in `spec/work_prompts.py`). `suggests` comes from how the recommendation starts, bold marks ignored.
- **missing**: with no Summary, `null`; a point that says only `None` or `Nothing …` is left out.
- **try**: `What to open`, `What to do` and `What you should see`, without the tester's `Cards checked:` line; a walkthrough without those headings gives its lines as the steps.
- **walkthrough**: the latest walkthrough, unless it was sent before the latest passing build or fix. The runner writes it before the review, so it is never compared with the review.
- **checks**: the last result of each check by name, and text such as `3 passed, 1 failed`, or `none yet`.
- **test build**: the number in the output of a passed `on the test site` check, or undefined.

## Out of scope
Showing any of it.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Reads a build review's short structure, the tester's walkthrough and the latest checks, for the review page and
 * Waiting for you ("Planner: build reviews open as a short, structured page"). */
import type { Task } from './types.ts'
import type { WorkCheck, WorkDocument } from './workTypes.ts'
import type { BlockLine } from './documentBlocks.ts'
import { latestRound } from './decisions.ts'
import { documentLines } from './workText.ts'

export interface ReviewParts {
  /** What the person can now do, in a sentence or two. */
  summary: string
  /** What the reviewer suggests, or null when it does not say. */
  suggests: 'approve' | 'send back' | null
  /** What to check before answering, each with its line, so a comment on it lands there. */
  points: BlockLine[]
  /** What was built, file by file. */
  built: string[]
}
export interface TryIt { open: string[]; steps: string[]; see: string[] }

const HEADING = /^#{1,6}\s+(.*?):?\s*$/
const MARKER = /^\s*(?:[-*+]|\d+[.)])\s+/

/** The lines under the heading with this name, blank ones left out, up to the next heading; null with no such heading. */
function under(body: string, name: string): BlockLine[] | null {
  const lines = documentLines(body)
  const start = lines.findIndex((l) => HEADING.exec(l.trim())?.[1].toLowerCase() === name)
  if (start < 0) return null
  const out: BlockLine[] = []
  for (let i = start + 1; i < lines.length && !HEADING.test(lines[i].trim()); i++) {
    if (lines[i].trim() !== '') out.push({ line: i + 1, text: lines[i].replace(MARKER, '').trim() })
  }
  return out
}

const texts = (lines: BlockLine[] | null): string[] => (lines ?? []).map((l) => l.text)
const NOTHING = /^(none|nothing)\b[^.]*\.?$/i

/** The review's short parts, or null for one without a Summary, such as a review written before there was one. */
export function reviewParts(body: string): ReviewParts | null {
  const summary = texts(under(body, 'summary')).join(' ')
  if (summary === '') return null
  const said = (texts(under(body, 'recommendation'))[0] ?? '').replace(/[*_`]/g, '').toLowerCase()
  return {
    summary,
    suggests: said.startsWith('approve') ? 'approve' : said.startsWith('send back') ? 'send back' : null,
    points: (under(body, 'check before you answer') ?? []).filter((p) => !NOTHING.test(p.text)),
    built: texts(under(body, 'what was built')),
  }
}

/** The walkthrough as what to open, what to do and what to see; one without those headings gives its lines as the steps. */
export function tryIt(body: string): TryIt {
  const steps = under(body, 'what to do')
  const keep = (lines: string[]) => lines.filter((l) => !/^cards checked:/i.test(l))
  if (steps === null) return { open: [], steps: keep(documentLines(body).map((l) => l.replace(MARKER, '').trim()).filter((l) => l !== '')), see: [] }
  return { open: keep(texts(under(body, 'what to open'))), steps: keep(texts(steps)), see: keep(texts(under(body, 'what you should see'))) }
}

/** The latest walkthrough, unless it was sent before the latest passing build or fix: then it is from an earlier build.
 * The runner writes it after the build and before the review, so it is compared with the build, not the review. */
export function currentWalkthrough(task: Task): WorkDocument | undefined {
  const last = latestRound(task, 'walkthrough')
  const built = (task.work?.steps ?? []).filter((s) => (s.role === 'build' || s.role === 'fix') && s.result === 'passed').map((s) => s.at).sort().at(-1)
  return last !== undefined && (built === undefined || last.submittedAt >= built) ? last : undefined
}

/** The last result of each check, in the order they first ran: a check that failed and then passed shows as passed. */
export function latestChecks(task: Task): WorkCheck[] {
  const last = new Map<string, WorkCheck>()
  for (const c of task.work?.checks ?? []) last.set(c.name, c)
  return [...last.values()]
}

/** For example `4 passed` or `3 passed, 1 failed`. */
export function checksText(checks: WorkCheck[]): string {
  const failed = checks.filter((c) => !c.passed).length
  return checks.length === 0 ? 'none yet' : (checks.length - failed) + ' passed' + (failed === 0 ? '' : ', ' + failed + ' failed')
}

/** The number of the test build the work is in, or undefined before it is on the test site. */
export function testBuild(task: Task): string | undefined {
  const on = latestChecks(task).find((c) => c.name === 'on the test site' && c.passed)
  return /test build (\d+)/.exec(on?.output ?? '')?.[1]
}
```
