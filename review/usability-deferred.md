# Planner usability: should-fix items deferred

These items come from the "Should fix" list in `review/usability-review.md`. Each is too big for tonight's run,
or is working as designed, so it is left for a later piece of work. Every other should-fix item was fixed
through its card, with a test.

## Fixed tonight, with a test (for reference)

- Steps laid out on three lines: each step is one row, with a small grey delete button (`check-rows` test).
- No sign that "Save changes" worked: the panel now says "Changes saved." (`saved-note` test).
- "Completed (n)" does not look tappable: every fold-out section shows an arrow that turns when open (`summary-arrow` test).
- Task details and the keyboard, in part: Escape now closes the panel, saving edits first (`escape` test).
- Error messages follow you to other pages: messages clear on a page change (`page-change` test).
- Empty "Save key" says nothing: it now says "Paste your key into the box first." (Settings `gemini` test).
- First-time user not pointed to the Guide: the empty My Day says where the Guide is (`first-visit` test).
- Edits lost when leaving the task details some other way (second round): opening another task, picking a page
  or searching now saves the edits first (`leave-saves` test).
- A Gemini error hidden behind the task details on a phone (second round): with a task open, messages show
  inside the panel, beside the steps (`messages-in-panel`, in the page's `suggest errors` test).
- The Guide's line on repeating tasks (second round): it now says the next one appears in its list and is not
  in My Day until you add it there (`content` test).
- Small wording, in part: Important has a subtitle (`important-subtitle` test); How it works no longer says
  "once you've set up your preferences" (`no-setup-words` test).

## Deferred

### Keyboard focus in task details, after ticking, and in the phone menu
Moving focus into the panel when it opens, back to the task after Close, to the next task after a tick,
and to the menu button after Escape.
Includes, from the second round: Escape closes the panel only once focus is inside it; straight after a
task opens, focus is still on the list row behind it.
Reason: it needs a focus plan shared by the page, the task list, the panel and the menu, built and tested
together, and four of those cards are being rebuilt tonight already.

### Tick circle and checkboxes at 44 by 44 pixels
They went from 20 to 24 pixels tonight (stylesheet card, `tap-size` test), which meets the minimum target size
in the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA. The review asked for 44 by 44.
Reason: 44-pixel targets need a larger tap area around each tick without making every row taller, which is a
layout change across the task rows, steps, to-dos and settings, to be designed and checked on a phone.

### List-side messages show inside the open task panel (third round)
With a task open on a computer, a message from the list side, such as "Write what the task is." for an empty task
or "Give the list a name.", now shows inside the panel below "Save changes", where it can be off screen.
This is a side effect of moving messages into the panel so a Gemini error is visible on a phone.
Reason: the fix is to show each message beside the box that caused it (list side or panel), which needs the page
to know where each message came from; the third and last review round for tonight has been used.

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

## Trip planner look review: deferred

- **The unticked checkbox in dark mode is the browser's own grey box.** Matching the inputs means
  `appearance-none` and a drawn check mark for every checkbox in both apps, with its own tests for
  keyboard focus and contrast. Ticked boxes already use the app's blue (`accent-blue-700`).
