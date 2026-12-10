# Planner usability review

Third round, 11 December 2026: the second round's two blockers and the remaining items checked again as a first-time user at 390x844 (phone) and 1280x800 (computer), in light and dark, with made-up tasks and every request outside this computer blocked.

## Must fix
None.

## Should fix
- Messages from the list side show up inside the task panel, often out of sight. New, computer: with a task open, pressing Add with an empty task box, or Add list with an empty name, puts "Write what the task is." or "Give the list a name." inside Task details, below "Save changes", which is below the bottom of the screen at 1280x800. Nothing seems to happen beside the box you just used. It does not stop anything (type a name and it works). Fix: show a message next to the thing that caused it; only Gemini and task messages belong in the panel.
- Edits in Task details lost without warning (a Must fix in the first and second rounds). Fixed. Edits now survive Close, Escape, adding a step, clicking another task in the list (computer), picking another page from the menu and searching (both sizes). A task deleted after editing stays deleted. Leaving with a blank Title keeps the old title, without saying so; that is reasonable.
- Gemini error hidden behind the task panel on a phone (a Must fix in the second round). Fixed: the message now shows inside the panel, just above Steps, in plain words, with a Dismiss button, on both sizes and in light and dark; it is gone after Dismiss and after changing page.
- The tick circle and checkboxes are too small to tap (24x24 pixels, 44x44 asked for). Deferred (see usability-deferred.md).
- Steps laid out badly. Fixed.
- No sign that "Save changes" worked. Fixed: "Changes saved." appears under the button.
- A repeating task seems to vanish when ticked. Deferred (see usability-deferred.md). The Guide now says the next one "appears straight away in its list" and "is not in My Day until you add it there", which explains what you see.
- "Completed (n)" does not look tappable. Fixed: it has an arrow that turns when opened.
- Task details and the keyboard, including Escape doing nothing until focus is inside the panel. Escape closing the panel and keeping edits is fixed; the rest is Deferred (see usability-deferred.md).
- Ticking a task with the keyboard loses your place. Deferred (see usability-deferred.md).
- No "Skip to main content" link. Deferred (see usability-deferred.md).
- The phone menu loses focus on Escape. Deferred (see usability-deferred.md).
- Search box keeps its text, and Back reopens a closed task. Deferred (see usability-deferred.md).
- Error messages follow you to other pages. Fixed.
- Focus plans give little feedback. Deferred (see usability-deferred.md).
- Settings storage buttons do not show which one is in use. Deferred (see usability-deferred.md).
- Settings, Gemini key: empty "Save key" now says "Paste your key into the box first." Fixed. "Key saved." staying on the page is Deferred (see usability-deferred.md).
- A first-time user is not pointed to the Guide. Fixed.
- Dates are written three ways. Deferred (see usability-deferred.md).
- Small wording and consistency points. Important's subtitle and the How it works wording are fixed; the rest is Deferred (see usability-deferred.md).
- Restore after a deletion (a Must fix in the first round). Fixed: the deleted task comes back with its steps and the page says "Backup restored."
- "Delete task" with no confirmation (a Must fix in the first round). Fixed: it is red and asks "Delete this task? This cannot be undone."
- Renaming a list put the old name back in the box (a Must fix in the first round). Fixed: the box keeps the new name and says "List renamed."
- "Use Google Drive" offered but not working (a Must fix in the first round). Fixed; proved by that browser test, run at the end: e2e/layout.spec.ts contains 'Settings shows no Google Drive button until Drive is set up, and an open task can be closed on a phone'. The Guide, How it works and the Apps home page no longer tell people to use Google Drive.

## Works well
- Task details now keeps what you type however you leave it, so moving between tasks on a computer feels like Microsoft To Do.
- Gemini problems are explained where you are looking, in plain words, and a mocked reply arrives as separate, tidy steps.
- Adding a task is quick: type and press Enter, the box clears and keeps focus, and the Repeat choice resets to Never.
- Back up and restore does what a user expects, with a dated file name, "Backup restored.", and "This file is not a Planner backup." for a wrong file.
- Deleting a task or a list asks first, with a red button and a plain "Keep it" way out.
- The Guide explains where a repeating task's next copy goes.
- Dark mode is legible and consistent on every screen checked, at both sizes.
