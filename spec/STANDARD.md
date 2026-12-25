# Spec standard for building code with a local model

A way to write down what one source file must do, so that a local model can write the file alone and
a person can read the spec in two minutes. Claude (or a person) writes the cards and the tests, and
diagnoses a card that fails. The model's code and its retries cost no Claude tokens; code Claude has already
written and tested goes in the card's "Exact code" section and is applied as it stands.

**How far this is proven.** It comes from one build: this to-do app, with one model
(Qwen3-Coder 30B on Ollama, on a Mac). Every file under `src/` (18 files, 1,381 lines) was written
by that model from a card in `spec/cards/`, in 123 attempts and about 87 minutes of model time. Most of those attempts were spent finding the
causes in the table at the end; once they were fixed, a card took 1.4 attempts on average (each card's last run, the rebuilt ones included).
It has not been tried on another project or another model. What changed along the way, and why, is
in `spec/findings.html`.

## How the pieces fit

- **A card** (`spec/cards/<file>.md`) says what one file must do.
- **Its tests** (`tests/<file>.test.ts`) check every rule in the card. They are written before the model runs.
- **The builder instructions** (`spec/BUILDER.md`) are sent with every card. They are written for
  this project (React, TypeScript, Vite, and its lint rules), so a new project writes its own,
  taking the lint rules from its own lint config. They hold what is true of every file: reply format, TypeScript and React habits, the lint rules that fail the build,
  and what no file may contain (for example browser validation attributes).
- **The runner** (`python3 spec/qwen_build.py spec/cards/<file>.md`) applies the card's exact code when it has any.
  Otherwise it sends the model the builder instructions, the card, what every file under `Depends on` exports
  (the full text after two failures, and always for a stylesheet), and the full text of the tests.
  It writes the reply to the file, runs the tests, the typecheck and lint, and sends any failures back.
  It stops when everything passes, after 3 attempts (then it hands the card on to the next builder) or 30 minutes for that card, or when it cannot pass:
  the prompt is too big for the model, or it was cut off. When the same first failure comes back on two attempts,
  it hands the card off (exit 4), and the card goes to the next agent on the build ladder (Claude): the build queue
  (`spec/queue_handoff.py`) and a work order's runner both pass it on. That agent builds it through the card's exact
  code, and `qwen_build.py` then checks the file again without asking a model. While Claude is running low, the card
  stays failed for Ben instead.
- **What the runner needs.** Ollama running on this computer with the model pulled
  (`ollama pull qwen3-coder:30b`), Python 3, and the project's own `npx vitest`, `npx tsc -b` and
  `npx eslint`. To use it on another project, copy `qwen_build.py` and `provenance.py` and change the
  commands in its `check` function if that project tests or lints differently.
- **The run log** (`spec/runs.jsonl`) records every attempt; `python3 spec/provenance.py` proves the
  files under `src/` are exactly what was last built from their cards (it compares file hashes).

## Start here

1. Write the card from `spec/TEMPLATE.md`, and its tests, one test per rule.
2. Check the tests: `npx tsc -b` shows no errors in the test file, and `npx vitest run <test file>` fails
   only because the file the card describes is missing or empty (it does not export what the tests import).
3. Make sure every file under `Depends on` already exists and passes its own tests.
4. Run `python3 spec/qwen_build.py spec/cards/<file>.md` and wait.
5. If it fails, read the last errors it prints and fix the cause (see "When a card fails"), then run it again.

## A card

Copy `spec/TEMPLATE.md`. A card has these parts, in this order.

**Header lines.**
- `File:` the one file the model writes.
- `Tests:` the test file (or files), or `none`. The model sees them in full, so the card and the tests must agree.
- `Depends on:` the files this file imports directly, or `none`. The model sees them in full.
  It may import from them; it need not use them all. Do not list files only reached through another file.

**Purpose.** One or two sentences a person can read: what the file is for.

**Interface.** The exact exports, as TypeScript. Functions are shown as signatures without bodies;
the model writes the bodies. Types, classes and constants are shown in full, with short doc comments
where useful. The model copies this block, import lines included, so it must list every `import` the
types need: a missing import is copied as missing.

**Rules.** Each rule is one line, named with a short slug, and covers one behaviour: one action, or
one input and how it is checked. A rule may list a few checks of that one behaviour (a task title is
trimmed, must not be blank, and is at most 200 characters). Give a worked example (a call and its
result) whenever the result is not plain from the sentence; "deleting a list removes it" needs none.
Text in backticks is exact: "an `<h1>` reading `To-do lists`" means that exact text. Backticks also mark
code (`addList(s, 'Shopping', 'a')`). Where part of a message varies, say which part in words
("with the existing list's name").
When a rule uses something from a dependency (`isValidDate`, `actions.addTask`), name the export as the
dependency file spells it. When two rules could collide (a blank title for a list that does not exist),
say which check comes first. When a rule depends on something being absent, say so in that rule ("no `required` attribute"),
even when the builder instructions already forbid it: the model followed the card, not the general rule.
For a file that lays out a page, a rule may describe one region of the page (the header, the main area).

**Shape** (optional). A short skeleton the model must follow. Add one when a first run shows the
model needs it, and at the start for a file that lays out a page (give the element skeleton, top to bottom).
For a file with many similar members, a Shape with one member written out in full helped the state hook;
the store, whose members are each different, passed without one. Where a Shape repeats text from a rule,
keep the two identical; the rule is what the tests check.

**Out of scope.** What not to build, so the model does not add it.

**Exact code** (optional, always the last section). Code that has already been tested in a scratch copy, in one
fenced block (use four backticks when the code holds three). The runner applies it and runs the checks; the
model is not asked.

- **A change to a file** is written as edit blocks, each SEARCH matching the current file exactly once:
  `<<<<<<< SEARCH`, the old lines, `=======`, the new lines, `>>>>>>> REPLACE`.
- **A new or rewritten file** is the whole file, with no edit blocks.
- **Do not write it by hand.** Make and test the change in a scratch worktree, then run
  `python3 spec/card_code.py spec/cards/<file>.md` there: it writes the section and puts the file back.
- **Replace the section with each change.** It holds the latest change only. Update the Rules too: they say what
  the file does, and they are what a person reads.
- **If it fails, the old file is put back** and the card is marked failed. Fix the code in the card.
- **Leave the section out** to have the local model write the file. Use this when nobody has written the code yet.

## Tests

- One test per rule, named with the rule's slug (see Rules, above), so a failure names the rule it breaks.
  A test may hold several checks of that rule. `tests/store.test.ts` is the example to copy.
- Test what a user would see (text, roles, labels), not how the code is arranged inside.
  A test may rely on what a dependency renders (the app's layout test finds the list panel's `nav`).
- Write them before the model runs, and check them first: they must typecheck on their own
  (the runner refuses to start otherwise), and each new test file should fail against a missing or empty file
  for the right reason (a missing export, not a missing browser feature in the test environment).

## Order and size

- Build in dependency order: types, then pure logic, then the hook, then components, then the page.
  A card's dependency files must already exist and pass, because the runner sends them with it.
- One card per file; files up to about 150 lines, each with one job; code needed twice goes into one file that both import (the `apps-architecture` skill). Larger features become several cards with `Depends on`.
- The 18 cards in this build ran from 17 to 78 lines. The store (54 lines) passed first time; the
  state hook (78) passed first time once it had a Shape. Every repeated failure traced to a cause in the table below.

## When a card fails

Read the failing check, then change the card, the builder instructions, the tests or the test setup,
never the model's code. Suspect the tests or the test setup first when the model's code looks right
or the error points into a test file. In this build every failure was fixed that way; the table says which file changed.

| What the model did | What changed, and where |
|---|---|
| Repeated one lint error 7 times, not knowing the rule | `BUILDER.md`: list each lint rule that fails the build, with how to satisfy it |
| Built a generic helper it could not type | The card (`useTodos.md`): add a Shape. `BUILDER.md`: write similar functions out in full |
| "Failed" on type errors that were in the tests | The tests; and the runner now refuses to start until they typecheck |
| Left out an import the Interface did not show | The cards: Interface blocks list every import their types need |
| Wrote correct code that the test environment could not run (no `Blob.text()`) | The test setup (`tests/setup.ts`) |
| Added browser validation that hid an error message, twice | `BUILDER.md`: no browser validation attributes; and the card (`TaskItem.md`) says so in its own rule |
| Put a warning in the wrong place on the page | The card (`App.md`): add a Shape with the page skeleton |
