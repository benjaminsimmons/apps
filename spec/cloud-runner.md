# The cloud runner: building work orders while the Mac is off

The brief a Claude cloud session (Claude Code on the web or the phone) follows to carry on a sprint's work
when the Mac is off. The Mac runner (`spec/work_runner.py`) does the same job when the Mac is on.
Both take each step through one function, `work_runner.take_step`.

## When to use it

- Use it only when the Mac is off, or will be for a while. While the Mac is on, its runner does the work.
- Never run both on one task at the same time. Each appends steps to its own copy of the work order,
  and two runners would each add the same step.
- In the cloud there is no Qwen, and no Ollama to run it. Claude does Qwen's roles: the cards,
  the build and its typing, and the fixes.

## The first checks, done by hand, once, and recorded

**Can the Drive connector write Claude's copy?** The Mac runner writes progress to Claude's copy of the Planner
file, `planner-claude.json`, in Drive. A cloud session has only the Google Drive connector, and that connector
may refuse to change a file it did not make.

1. In a cloud session, ask the Google Drive connector for the metadata of `planner-claude.json`.
   Read its `canEdit` capability.
2. If `canEdit` is true, try one harmless change: update the file with its own content, unchanged.
3. Record the answer in the result line below, with the date, and on the Planner task
   "Build queue: a runner in a Claude cloud session that builds work orders while the Mac is off".

If the connector cannot write the file, progress goes back through GitHub issue comments.
That is what `spec/cloud_runner.py` does today: it never writes to Drive.

**Does Claude Code run headless in the session?** The runner's `claude-cloud` agent runs `claude -p`.
Run `claude --version`, then `claude -p "Say hello" --output-format json`, in the repository folder.
Both must work, signed in, and the nested Claude must be allowed to edit files and run commands there.

Result of the first checks: **not yet done.**

## The work order on an issue

One GitHub issue holds one task's work order. Whoever posts the first one copies it from Planner:
the Planner task "Planner: post work orders as GitHub issues for runners that cannot reach Drive" will do it,
and until then Ben posts it by hand. The issue body holds a fenced `json` block:

````text
A short line for people.

```json
{
  "task": "<the task's exact title>",
  "notes": "<the task's notes, optional>",
  "specCards": "<the task's card names, one per line, optional>",
  "decisions": [ "<Ben's decisions on the task, optional, copied from Planner>" ],
  "work": {
    "roles": { "build": "qwen" },
    "steps": [ { "role": "build", "agent": "qwen", "attempts": 1, "minutes": 4.5,
                 "result": "passed | failed | handed off", "at": "<time>", "note": "<optional>" } ],
    "checks": [ { "name": "tests", "passed": true, "output": "<optional>", "at": "<time>" } ],
    "cost": { "claudeTokens": 0, "geminiTokens": 0, "qwenMinutes": 0 },
    "documents": [ { "type": "cards | build review | walkthrough | plan | result", "round": 1,
                     "body": "<text>", "submittedAt": "<time>", "by": "<agent>" } ]
  }
}
```
````

This is a short copy of the work order's shape. The full shape will be in `spec/work-order.md`
once the Planner branch lands; `spec/work_step.py` (`empty_work`) is the shape the runners write today.

Each runner reports by adding a comment of the same shape: one short line, then the updated block.
The notes, cards and decisions are carried forward unchanged in every comment.

- The latest good block wins: the comments in order after the body, and the last good block in each.
- Only trusted authors count. A comment counts when its author is the repository's owner, a member or a
  collaborator, or a login given with `--trust`. The body counts when its author is the repository's owner
  (read with `gh repo view --json owner`) or a login given with `--trust`.
- A block that is not valid JSON, lacks the task or the work, names another task, or has an untrusted author
  is reported in the next comment and otherwise ignored.
- Bodies typed in GitHub's web editor (with CRLF line endings) are read the same as any other.

The test fixture `spec/fixtures/github-issue-work-order.json` is a made-up issue in exactly this shape.

## Starting from the branch

1. Open the cloud session on the apps repository, on the sprint's branch (never `main`):
   `git fetch origin && git switch <sprint branch> && git pull`.
2. Install what the trust checks need: `npm ci`, then `npx playwright install chromium`. Following the walkthrough on the screens
   needs Google Chrome too (`npx playwright install chrome`); without it the walkthrough says nobody has tried its steps.
3. Check `gh` can read the issue: `gh issue view <number>`, and note the login `gh` posts as (`gh api user -q .login`).
4. To let Gemini test, set `GEMINI_API_KEY` in the session's environment. Without it, the test step waits.

## The commands

```sh
python3 spec/cloud_runner.py --issue <number> --once --trust <gh login>   # run one step, post one comment
python3 spec/cloud_runner.py --issue <number> --trust <gh login>          # run steps until a pass runs nothing
```

Give `--trust` the login the session's `gh` posts as, unless it is the owner, a member or a collaborator.
Otherwise the runner will not read its own comments.
Without `--once`, the runner stops when a pass runs nothing (it waits, or no agent is left),
and after 12 passes at most.
Each pass prints one line: what ran, the stage now, and what happens next.

## Who does each role in the cloud

The runner works out the stage and the next step exactly as the Mac runner does (`spec/work_order.py`),
and acts on Ben's decisions carried in the block: a build review sent back is fixed, tested again, then reviewed as a new round.
It then moves each agent that is not there to the one that is:

| Role | On the Mac, by default | In the cloud |
| --- | --- | --- |
| Cards | Claude, then Gemini | `claude-cloud` writes the spec cards, following `spec/STANDARD.md`. |
| Build | Qwen, then Claude | `claude-cloud` builds and types the code, and the trust checks run after it. |
| Test | Gemini, then Qwen, then Claude | Gemini, when `GEMINI_API_KEY` is set. Otherwise the test waits. |
| Fix | Claude, then Gemini | `claude-cloud`, then Gemini. The trust checks run after it. |
| Review | Claude, then Gemini | `claude-cloud` writes the build review. |

**The tester rule.** The tester is never the builder's model, or after a fix, the model that made it. `claude-cloud` counts as the same model as `claude`
(`work_order.MODEL_OF`), so a build by Claude on the Mac is not tested by Claude in the cloud, nor the other way round.
In the cloud Qwen and Claude both become `claude-cloud`, so the only other agent left is Gemini.
Gemini runs only when `GEMINI_API_KEY` is in the environment. Otherwise the test step waits,
and the runner posts one comment saying so (not one per pass).

**Tries.** After three failed tries in a row at a role, the role is handed off, as on the Mac.
In the cloud there is usually nobody else on the ladder, so the task then waits for Ben, and nothing more is posted.

`claude-cloud` is the `claude` adapter under its own name, so the work order shows the step was done in the cloud.
Its tokens go into `claudeTokens`.

**Build and fix keep provenance.** Every file under `src/` must be built from its card (`python3 spec/provenance.py`).
The build and fix prompts for Claude (`work_prompts.prompt_for`) tell the nested `claude -p` how:
make and test the change in a scratch copy, write the card's "Exact code" with `spec/card_code.py`,
and apply it with `python3 spec/qwen_build.py spec/cards/<card>.md`, which asks no model, so it works without Ollama.
The prompt names every card the task builds, in order: those its `specCards` names, then those its approved
cards document adds.

**Cards documents.** A cards document gives each file under a heading line `### File: spec/cards/<name>.md`
(or `tests/<name>.test.ts`), its whole text between two lines of four backticks.
The cards step fails when the document gives no card, or a file outside spec cards and tests.
Once Ben approves the cards (or they need no approval), the runner writes those files into the checkout
before the build (`spec/work_cards.py`).

The trust checks are the Mac runner's: tests, typecheck, lint, build and browser tests.
A build or fix passes only when Claude passed and every check passed.

## What the cloud does not see

- **Ben's Agents settings.** The cloud uses the default ladders, with Qwen and Claude moved to `claude-cloud`.
  A pause set on the Agents page, the waiting limit and "Claude running low" are not seen.
  Do not start the cloud runner while Planner is paused.
- **Decisions made after the issue was posted.** Only the decisions copied into the block count.

## What the cloud session never does

- It never pushes to `main`, and never merges a pull request. Merging is Ben's.
- It never writes to Drive or to any Planner file. Progress goes back only as issue comments.
- It never records Ben's decisions. Approving or sending back a build review is Ben's, in Planner.
- It commits on the sprint's branch and pushes that branch at the end of each piece of work,
  because a cloud session's container is thrown away.

## How the Mac picks the comments back up

When the Mac is back on, before its runner starts:

1. Read the issue's latest work order: `gh issue view <number> --json title,body,author,comments`,
   then `cloud_issue.work_order(issue, owner=<repository owner>)` in `spec/cloud_issue.py`.
2. Check its steps start with the steps Planner already has for the task. Steps are only ever appended,
   so anything else means the two runners overlapped.
3. Write it to Claude's copy with `scripts/planner_edit.ts`, as one `setWork` call
   (`work_runner.planner_edit` does the prepare and the write).
4. Close the issue, saying the work order is back in Planner. The Mac runner carries on from there.

## Mac setup

The adapters, and what each needs on the Mac (Claude Code, the Gemini key, Qwen on Ollama),
are in `spec/agents/README.md`.
