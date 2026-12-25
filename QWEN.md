# QWEN.md

How Qwen Code works in this repository. A React and TypeScript app with no server.

## Order of work
1. Read the brief. Find the code it is about with `grep_search`, then read those files and their tests.
2. Read a file before you edit it. Make the smallest change that does what the brief says.
3. Write or update the tests: one for each line under Done when.
4. Run the checks. Read the first failure's Expected and Received, find the cause, then change the code.

## Checks
- One test file: `npx vitest run tests/<name>`
- All tests: `npx vitest run`
- Types: `npx tsc -b`
- Lint: `npx eslint --quiet .`

## Project layout
- Source: `src/<app>/` (logic `.ts`, components `.tsx`), shared code in `src/shared/`
- Tests: `tests/<app>-<Module>.test.ts` or `.test.tsx`; fixtures in `tests/*-fixtures.ts`

## Rules
- Use a type you have seen, or define it. When an interface gains a property, update every fixture that makes one.
- Import with the file ending: `./workText.ts`, `./TaskPanel.tsx`.
- Never write the same markup or logic twice: put it in one constant or function.
- Call React hooks before any early return.
- No `any`, no unused names. Update a comment your change makes wrong.
- Data functions are pure: return new data, never change what was passed in. Unknown IDs change nothing.
- Component tests start `// @vitest-environment jsdom` and use `afterEach(cleanup)`.
- Remove any scratch or debug file you made.
- If a test you just wrote fails, check its setup first: is the sample data in the state the test needs? Never change code
  the brief does not mention to make your own test pass.
- If the same test fails twice, re-read the test and the whole function, then rewrite that function.
