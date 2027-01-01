# The work order: the one shape both sessions build to (AI development 2026-12-22)

The Planner session owns this shape and commits it as `spec/work-order.md` on `ai-dev-planner`.
The build queue session builds to this copy until the branches merge. If the Planner session changes a field,
it writes the change at the end of this file under "Changes", with the time, so the other session can follow it.

## On each task (Planner's `Task`), optional field `work`

```ts
type AgentName = 'qwen' | 'gemini' | 'claude' | 'claude-cloud' | string   // any adapter name: agents are swappable
type Role = 'cards' | 'build' | 'test' | 'fix' | 'review'

interface WorkOrder {
  roles: Partial<Record<Role, AgentName>>          // who does each role on this task; missing = the Agents page default
  steps: WorkStep[]                                 // appended by runners, never rewritten
  checks: { name: string; passed: boolean; output?: string; at: string }[]
  cost: { claudeTokens: number; geminiTokens: number; qwenMinutes: number }
  documents: WorkDocument[]                         // sent documents are never edited; a correction is a new round
  triedAgainAt?: string                             // Planner's: when Ben last pressed Try again; only the steps after it count
}
interface WorkStep { role: Role; agent: AgentName; attempts: number; minutes: number;
                     result: 'passed' | 'failed' | 'handed off'; at: string; note?: string }
interface WorkDocument { type: 'plan' | 'cards' | 'build review' | 'walkthrough' | 'result';
                         round: number; body: string; submittedAt: string; by: AgentName;
                         moved?: { fingerprint: string; name: string; taskId: string } }   // Planner's: the text is in its own file, body is ''
```

## Decisions: written by the app only, on Ben's button press

```ts
interface Decision { documentType: WorkDocument['type']; round: number;
                     answer: 'approve' | 'send back' | 'drop';
                     comments?: { line: number; text: string; comment: string }[];
                     fingerprint: string;   // short hash of the exact document body approved
                     at: string }
// Task.decisions?: Decision[]
```

- An approval counts only while its fingerprint matches the current round's body, or its `moved.fingerprint` once the text has moved. Changed text needs approving again.
- Approving an earlier document again later makes every later approval of that task need approving again.
- An agent's copy file (`planner-<agent>.json`, the same shape as `planner-claude.json`) never carries decisions
  or the control settings: the merge drops them, and `scripts/planner_edit.ts` refuses to write them.

## Stage: worked out, never stored

`stage(task)` is a pure function of `work` and `decisions`, in this order:
`cards` (a cards agent is named and has written no cards document yet, or there is no approved cards document when cards need approval) → `build` (no passing build step) →
`test` (no passing test step by a different agent from the builder) → `review` (no review document) →
`waiting for Ben` (a build review document with no decision on its round) → `sent back` (latest decision is send back) →
`approved` → `released` (a check named `released` passed). `drop` ends it at `dropped`.
Cards need approval when Gemini wrote them, or when the task touches saved data.

## Settings (Planner `settings.agents`), written by the app only

```ts
interface AgentSettings { roles: Record<Role, AgentName[]>;   // the ladder per role, cheapest first
                          claudeRunningLow: boolean;          // moves fix to gemini first, and cards to gemini when Claude is out
                          paused: boolean;                    // no new work starts
                          waitingLimit: number }              // default 5: no new build while this many wait on Ben
```

## How runners use it

- The Mac runner reads Ben's file and the merged copies on the Mac (Drive sync), picks tasks whose stage it can act on,
  respects `paused` and `waitingLimit`, and writes steps, checks, cost and documents to its own copy file through
  `scripts/planner_edit.ts`.
- A runner that cannot reach Drive (a Claude cloud session) reads the same work order from a GitHub issue body:
  a fenced ```json block holding `{ "task": "<exact title>", "work": WorkOrder }`, and reports back as issue comments in the same shape.

## Changes
- 2027-01-01 (the App Builder sprint session): nothing builds from spec cards any more, and `spec/cards/` is gone. The role and the document keep the name `cards` in the file, and mean the brief. A document that is not a brief (`# Brief`) is never built from; the task's title and notes are used instead. A build never goes `back to the cards`. The app calls the two roles "Writing the brief" and "Writing the code". ("Build queue: remove the old spec cards and the code that builds from them")
- 2027-01-01 (the App Builder sprint session): a task whose next step has no agent left gets one failed check named `stopped`, whose output says why ("Build queue: when an agent uses up its tries at a build or fix, the task tells you and says what you can do"). Waiting for you lists it under Stopped. `WorkOrder` gains optional `triedAgainAt` (an ISO time), written only by the app when Ben presses Try again: only the steps after it count towards a role's tries and hand-offs, and `setWork` keeps Planner's value whatever a runner sends. Taking a step removes the check. The Mac runner writes the check; the cloud runner only says it in its comment.
- 2026-12-29 (the Planner sprint session): `WorkDocument` gains optional `moved: { fingerprint, name, taskId }`. A day after a task is finished, Planner moves its documents' text to `planner-finished-work-<task id>.json`, beside the Planner file, and leaves `body` empty; the text comes back when the task is opened again. An approval of a moved document is checked against `moved.fingerprint`. Runners never write those files, and leave an open task alone while a document's body is empty. `setWork` counts a moved document and the one with its text as the same, and keeps the task's own version, so the `on main` check still goes on a finished task. ("Planner: keep finished work orders' documents outside the main Planner file")
- 2026-12-26 (master session): a task that names no cards and has none written gets a brief in place of cards: the `cards` document then starts `# Brief`, holds at most a page, its cases under `## Done when` and, when the author wrote them, its tests as `### File:` blocks. The shape, the stages and the approval rules are unchanged, and a work order whose cards document gives cards still builds from them. A build or fix from a brief has the check `only the brief's files changed` before the trust checks, and never goes back to the cards by itself. In `spec/runs.jsonl` its files are recorded with `by: "brief"` and the task's title, and a file git merged from two builds with `by: "merge"`. ("Build queue: Claude writes a short brief, Qwen builds with Qwen Code, and Claude reads the change")
- 2026-12-24 (goal run): `settings.agents` gains optional `mainReleaseApprovedAt` (an ISO time), set by Approve under Release to main on Waiting for you. After each pass the runner (`spec/main_release.py`) releases integration to main by one merged pull request when that approval is later than the last release to main, something is queued (a passed `released` check and no `on main` one) and nothing is held (an open work order with `on the test site` and no `released`); each queued task then gets a passed `on main` check. Ben's choices: all of integration, held while a review build is unapproved. ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release")
- 2026-12-24 (master session): a work order waiting on Ben's build review is merged into integration by the runner after each pass (`spec/work_release.py --for-review`), so its build is on the test site while he reviews it, and gets a passed check named `on the test site` whose output is `test build <n>: <pull request>`. It is not ticked; once approved, the release ticks it without a second build. Ben's choice, for "Build queue: a work order waiting for review is built where Ben can open it".
- 2026-12-24 (goal run): `settings.agents` gains optional `claudeDayAllowance: { date, percent }` ("Planner: allow Claude a share of its weekly limit each day"): how much of Claude's weekly limit Claude may have used by the end of `date`, the local day it was set. On other days the allowance is the day of Claude's week times 14%, counted by the runner from the weekly reset, Wednesday being day 1. Once the weekly figure passes it, the runner counts Claude as running low until midnight.
- 2026-12-24 (goal run): `WorkStep` gains optional `claudeInputTokens`, `claudeOutputTokens` and `claudeCacheReadTokens` ("Build queue: record input, output and cache-read tokens separately"). Input includes cache writes; `claudeTokens` is now input plus output, so cache reads no longer count as use. Older steps with only `claudeTokens` still read. The runner also reads Claude's 5-hour and weekly use from `claude -p /usage` each pass, at most every ten minutes.
- 2027-01-01 (master session): the test step follows its walkthrough in a real browser (`spec/walk_through.py`): Gemini does each line on a preview of the build that starts with the made-up data in `spec/walk_sample.json`, with every outside address blocked, and the step fails at the first line that does not match. The tester is then told what the screens showed. When a later try still does not match, the app itself is probably wrong, so the step passes and the mismatch goes to the reviewer and Ben, in the `Screenshots` part. The walkthrough ends with a `Screenshots` part: how many lines were followed, each line that needs something a fresh browser cannot have, and the Google Drive folder of screenshots (`Claude/walkthroughs/<title>/round N, try N`). When the walk could not run (no key, no browser, Gemini down), the step still passes and that part says nobody has tried the steps.
- 2027-01-01 (master session): a build Ben sends back is fixed, then tested again, then reviewed as the next round. The stage stays `sent back` until that review is written; `next_role` gives `fix`, `test` and `review` in turn. The tester is never the model that made the fix. The tester and the reviewer are told what Ben asked for. A later round's review must open with `What you asked for` (a bullet for each point, starting `Done:` or `Not done:`) and `What changed` (one sentence, which is also that build's line in the change log); without them the review step fails.
- 2026-12-24 (master session): cards Ben sends back go back to the cards author, whoever wrote them and whether or not they needed approval: the stage is `cards` while Ben's latest answer on the latest cards round is send back. A new cards round is a fresh start: only steps after the last passed cards step count towards the build and the test, and every role's tries and hand-offs count from there, so the builders start again from the bottom of the ladder ("Build queue: new cards give the builders fresh tries"). Planner's `stage.ts` follows the same rules; the shared stage cases hold three.
- 2026-12-23 (runner session): before a test or review, the runner re-runs any trust check the standing build never ran (one added since it was built). If one fails, it records a failed build step by the builder with a note starting `re-checked and failed: ` and the check's output, and that step undoes every passed build before it: the stage is `build` again and the build is tried again. Planner's stage logic needs the same rule (the shared stage cases hold two).
- 2026-12-23 (runner session): provenance is a trust check, so a build or fix passes only when every file under src/ is its card's last build. A build or fix stopped by the card's own tests (qwen_build's "The card's tests have type errors of their own") is recorded as failed with a note starting `back to the cards: ` and the errors; the runner's next step is then a new cards round by the cards agent, with that error in its prompt. The stage stays `build` (no passing build), so the app may show that step as cards from the note: the Planner session's half.
- 2026-12-23 (runner session): the runner no longer reads `claudeMonthlyCap`. It counts Claude as running low while Claude's 5-hour or weekly window is at `settings.agents.claudeUsageLimit` (optional, a percentage, default 80), from the reading every headless Claude run leaves (`spec/agents/claude_limits.py`). While running low, every step Claude would take moves to Gemini first, the task's own choice and the review included; Claude stays the fallback. The app's `agentFor` and its running-low check are the Planner session's half.
- 2026-12-22 23:40 (Planner session): `WorkStep` gains optional `claudeTokens?: number`, the Claude tokens that step spent. The Agents page's monthly cap (`settings.agents.claudeMonthlyCap`) adds them up for the steps dated this UTC month; the task's `cost.claudeTokens` stays the running total. A runner that applies the cap treats Claude as running low when that sum reaches the cap, as it does for `claudeRunningLow`.
- 2026-12-22 22:27 (Planner session): `WorkOrder` gains optional `touchesSavedData?: boolean`, true when the task changes saved data, so "Cards need approval when … the task touches saved data" can be worked out. The types are in `src/planner/workTypes.ts`; a check is the named type `WorkCheck`, the same shape as before.
