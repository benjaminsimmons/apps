# Planner usability: should-fix items deferred

These items come from the "Should fix" list in `review/usability-review.md`. Each is too big for tonight's run,
or is working as designed, so it is left for a later piece of work. Every other should-fix item was fixed
through its card, with a test.

## Fixed tonight, with a test (for reference)

- Tick circle and checkboxes too small: every checkbox is now 24 by 24 pixels (stylesheet card, `tap-size` test).
- Steps laid out on three lines: each step is one row, with a small grey delete button (`check-rows` test).
- No sign that "Save changes" worked: the panel now says "Changes saved." (`saved-note` test).
- "Completed (n)" does not look tappable: every fold-out section shows an arrow that turns when open (`summary-arrow` test).
- Task details and the keyboard, in part: Escape now closes the panel, saving edits first (`escape` test).
- Error messages follow you to other pages: messages clear on a page change (`page-change` test).
- Empty "Save key" says nothing: it now says "Paste your key into the box first." (Settings `gemini` test).
- First-time user not pointed to the Guide: the empty My Day says where the Guide is (`first-visit` test).
- Small wording, in part: Important has a subtitle (`important-subtitle` test); How it works no longer says
  "once you've set up your preferences" (`no-setup-words` test).

## Deferred

### Keyboard focus in task details, after ticking, and in the phone menu
Moving focus into the panel when it opens, back to the task after Close, to the next task after a tick,
and to the menu button after Escape.
Reason: it needs a focus plan shared by the page, the task list, the panel and the menu, built and tested
together, and four of those cards are being rebuilt tonight already.

### A "Skip to main content" link
Reason: a link to `#main` changes the address, and the apps use the address for their pages, so a skip link
needs its own design (a button that moves focus) and a check in every app.

### Search box keeps its text, and Back reopens a closed task
Reason: it changes how the address is written when a task opens and closes (replace instead of add), which
touches the router and both apps' history; too big to do safely tonight.

### A repeating task seems to vanish from My Day when ticked
Reason: working as designed. The next copy is due on its next date (next week for a weekly task), so it is not
for today. The Guide should say this; that wording goes with the next Guide change.

### Focus plans feedback
Starting a second plan, confirming "Finish this plan", and "0 of 0 done" on a finished plan.
Reason: Focus plans are an extra most people never switch on; the three changes touch the plan view and the
data module, and are left for a Focus plans pass.

### Settings storage buttons do not show which one is in use
Reason: showing the current choice needs the storage kind passed to Settings from the app; it is left for the
next Settings change. The "Saved in:" line already says where tasks are kept.

### "Key saved." stays on the page
Reason: it shows only until you leave Settings, because the page is rebuilt when you come back; the reviewer's
case was staying on the page. Minor, left as is.

### Dates written three ways
Reason: changing Summary and the paste preview to the "10 Dec 2026" style touches two more cards and their
tests; left for a later wording pass.

### Small wording points not done tonight
The delete-list warning saying how many tasks go, "Add list" opening the new list, and the paste import message
staying during the next preview.
Reason: each changes behaviour in a card not otherwise rebuilt tonight; left for a later pass.
