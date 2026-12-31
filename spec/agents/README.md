# The build queue's agents

One adapter per agent, all behind one contract (`contract.py`), so the agent doing a role can be swapped by name.

- A `Job` goes in: the task's exact title, the role (`cards`, `build`, `test`, `fix` or `review`), the round,
  the prompt text, the card files a build or fix builds (in order) and the working folder.
- A `Result` comes out: the `output` text, the `checks` (`{name, passed, output, at}`, as in the work order),
  one `log` line (`{time, agent, role, task, passed, minutes, tokens}`, written with `log_line`), `passed`,
  and the `cost` (`{claudeTokens, geminiTokens, qwenMinutes}`, as in the work order).
- `agents.get(name)` gives the agent registered under a name; an unknown name fails, listing the known ones.
  Anything with a `name` and `run(job) -> Result` can be registered with `agents.register(name, factory)`.
- An agent that cannot run (no key, no executable, the model is down) returns a failed Result saying why.
  It does not raise.

| Name | What it runs | Where its cost goes |
| --- | --- | --- |
| `qwen` | Build and fix jobs: the job folder's own `spec/qwen_build.py` on each of the job's cards in order, stopping at the first that fails (exit 0 built, or 3 kept, passes; exit 4, the same first failure twice, fails with `"result": "handed off"` in its log, so the fix can go to the next agent). Other roles: the job's prompt sent to Qwen on Ollama. | `qwenMinutes` |
| `gemini` | The job's prompt sent to Gemini's `generateContent` REST API (the apps' model, `GEMINI_MODEL` in `src/shared/gemini.ts`). | `geminiTokens` |
| `claude` | `claude -p <prompt> --output-format stream-json --verbose --permission-mode acceptEdits`, run headless in the job's folder, loading only what a step needs: `--setting-sources project,local` (not Ben's global instructions, hooks or skills), `--strict-mcp-config` with no MCP servers, `--tools Read,Edit,Write,Glob,Grep,Bash` for a build or fix, but `Read,Glob,Grep,Bash` and `--permission-mode default` for the steps that reply with a document (cards, test, review), which never change a file, the short house rules (`HOUSE_RULES` in `claude.py`) through `--append-system-prompt`, and `--allowedTools` for exactly the check commands (`npx tsc`, `npx eslint`, `npx vitest`, `npm run build`, `python3 spec/provenance.py`), so a review can rerun them, and for a build or fix also the card build commands (`python3 spec/card_code.py`, `python3 spec/qwen_build.py`), so it builds each file from its card instead of editing src/; any other shell command is refused. Measured on a one-line edit: 209,852 tokens without these flags, 26,552 with them. Not `--bare`, which signs in with an API key only. `acceptEdits` lets a build or fix edit files without asking (Ben's decision, 2026-12-22); any other tool that needs approval, such as a shell command the folder's settings do not allow, is refused and the run carries on without it. | `claudeTokens` |
| `claude-cloud` | The `claude` adapter under its own name, for Claude Code inside a Claude cloud session (`spec/cloud_runner.py`, brief in `spec/cloud-runner.md`). It counts as the same model as `claude`, so it never tests what `claude` built. | `claudeTokens` |

**After a fix of a handed-off card.** Whichever agent fixes a file Qwen handed off writes the mistake it corrected
as one rule for the next build: `python3 spec/builder_rule.py "<rule>"`. The rule goes under "Rules learned from
fixes" at the end of `spec/BUILDER.md`, which every model build starts with; a rule already there is not added again.

## Claude's 5-hour and weekly limits

`claude_limits.py` keeps the newest reading of both windows in `claude-usage.json`, beside the runner log.
A headless run's `rate_limit_event` lines carry no figure until a limit is close, so at the start of each pass the
runner also runs `claude -p /usage --output-format json`, at most every ten minutes. It spends no tokens and gives
both figures with their reset times (recorded in `spec/fixtures/claude-usage-command.txt`). Claude counts as running
low once either window passes the Agents page's limit.

## Mac setup

**Claude Code.** The `claude` adapter looks for the executable in three places, in this order:

1. `CLAUDE_BIN` in the environment, when it is set.
2. `claude` on `PATH`.
3. The newest version the Claude desktop app has installed:
   `~/Library/Application Support/Claude/claude-code/<version>/<build>/claude.app/Contents/MacOS/claude`.
   Versions such as `2.1.354` are compared as numbers, and folders that are not versions are skipped.

If it is in none of them, the run fails with a message naming all three.
Claude Code must already be signed in on the Mac; the adapter never signs in.

**Gemini key.** The `gemini` adapter uses `GEMINI_API_KEY` from the environment when it is set.
Otherwise it uses `GEMINI_TEST_KEY` from `.env.local` at the root of the repository, the same file
`scripts/save_gemini_key_to_drive.py` reads. `.env.local` is never committed.
The key is sent in a request header, never in the address. Any error has the key taken out of it,
so it never reaches a Result or a log line. With no key, the run fails saying so.

**Qwen.** Runs on Ollama on the Mac. A build from a brief uses `qwen36-27b-96k` and starts Ollama if it is off.
Cards in a work order and plain questions use `qwen3-coder:30b`, and Ollama must already be running for them.
Qwen uses the same model lock as `spec/qwen_build.py`, so only one worktree talks to the model at a time.

## Tests

`python3 -m pytest spec/test_agents.py` fakes every model call. No test calls Ollama, Gemini or Claude,
uses the network, or reads the real `.env.local`.
