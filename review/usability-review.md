# Planner usability review

Second round, 11 December 2026: the first round's fixes checked again as a first-time user at 390x844 (phone) and 1280x800 (computer), in light and dark, with made-up tasks and every request outside this computer blocked.

## Must fix
- Edits in Task details are still lost without warning when you leave the task another way. Task details, both sizes. Fixed for the ways the first round tried: changing the Title or Notes and then pressing Close, pressing Escape, or adding a step all keep the edit. Still broken: on a computer, typing in Notes and then clicking another task in the list opens that task and silently drops the typing; on both sizes, typing and then picking another page from the menu (for example Important) or searching does the same. Users of Microsoft To Do expect changes to stick. Fix: save the open task's edits whenever the panel goes away, not only through Close and Escape (or save each field as it changes).
- On a phone, a Gemini error cannot be seen. Task details, phone. The message is now in plain words ("Could not reach Gemini. Check your internet connection and try again.", "Gemini did not accept your key. Check it in Settings."), has a Dismiss button and clears when you change page, so it no longer follows you round; that part is fixed, and on a computer it shows beside the panel. But on a phone the panel covers the whole screen and the message sits behind it: you press "Suggest steps with Gemini", the button says "Asking Gemini…", then nothing happens. Someone with a mistyped key is never told to check it. Fix: show the message inside the Steps section, under the button, as the first round asked.

## Should fix
- The tick circle and checkboxes are too small to tap. Still open: they grew from 20x20 to 24x24 pixels, but the first round asked for a tap area of at least 44x44; the task name button is still 36 pixels tall.
- Steps laid out badly. Fixed: each step is one 44-pixel row with its checkbox, name and a small grey delete cross.
- No sign that "Save changes" worked. Fixed: "Changes saved." appears under the button. The top bar's "Saved" is still hidden on a phone, but the new note covers it.
- A repeating task seems to vanish when ticked. Deferred (see usability-deferred.md). Note that the Guide still says "the next one appears straight away", which is what makes it look lost from My Day.
- "Completed (n)" does not look tappable. Fixed: it has an arrow that turns when opened.
- Task details traps keyboard and screen-reader users. Partly fixed, the rest deferred (see usability-deferred.md). Escape now closes the panel and keeps edits, but only once you have clicked or tabbed into the panel: straight after opening a task, focus is still on the list row behind, so Escape does nothing. After Close, focus still drops to the top of the page.
- Ticking a task with the keyboard loses your place. Deferred (see usability-deferred.md).
- No "Skip to main content" link. Deferred (see usability-deferred.md).
- The phone menu loses focus on Escape. Deferred (see usability-deferred.md).
- Search box keeps its text, and Back reopens a closed task. Deferred (see usability-deferred.md). Both still happen: "milk" stays in the box on My Day, and Back after Close reopens the task.
- Error messages follow you to other pages. Fixed: "Give the list a name." is gone when you open a list.
- Focus plans give little feedback. Deferred (see usability-deferred.md).
- Settings storage buttons do not show which one is in use, and "Keep in this browser" gives no feedback. Deferred (see usability-deferred.md).
- Settings, Gemini key: empty "Save key" says nothing. Fixed: it says "Paste your key into the box first." The "Key saved." note staying on the page is deferred (see usability-deferred.md).
- A first-time user is not pointed to the Guide. Fixed: the empty My Day says "New here? The Guide in the menu shows how Planner works."
- Dates are written three ways. Deferred (see usability-deferred.md); Summary still says "Today is 2026-12-11."
- Small wording and consistency points. Important's subtitle and the How it works wording are fixed; the delete-list warning count, "Add list" opening the new list, and the paste import message are deferred (see usability-deferred.md).
- Restore after a deletion (a Must fix in the first round). Fixed: after deleting "Buy oat milk" and restoring the backup, the task came back with its steps, the page says "Backup restored.", and the section now says plainly that deleted tasks come back.
- "Delete task" with no confirmation (a Must fix in the first round). Fixed: it is red and asks "Delete this task? This cannot be undone." with "Yes, delete this task" and "Keep it". Close is still a button in the same row rather than a cross at the top right, but a slip no longer loses anything.
- Renaming a list put the old name back in the box (a Must fix in the first round). Fixed: the box keeps "Weekly shop", "List renamed." appears, and pressing Rename again changes nothing.
- "Use Google Drive" offered but not working (a Must fix in the first round). Fixed; proved by that browser test, run at the end: e2e/layout.spec.ts contains 'Settings shows no Google Drive button until Drive is set up, and an open task can be closed on a phone'. The Guide, How it works and the Apps home page no longer tell people to use Google Drive (only "Google Drive for desktop" with a folder).

## Works well
- Adding a task is quick: type and press Enter, the box clears and keeps focus, the Repeat choice resets to Never, and an empty task gets a clear "Write what the task is." message.
- Back up and restore now does what a user expects, with a dated file name, a "Backup restored." message, and "This file is not a Planner backup." for a wrong file.
- Deleting a task or a list asks first, with a red button and a plain "Keep it" way out.
- Steps read cleanly as one row each, and Gemini's suggested steps (with a mocked reply) arrive as separate, tidy steps.
- The phone menu opens and closes by its button, by picking a page and by tapping outside, and stays reachable with a task open.
- Dark mode is legible and consistent on every screen checked, at both sizes.
- Messages no longer follow you between pages, and each can be dismissed.
