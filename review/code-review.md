# Code review

Third review by a fresh code-review subagent, 2026-12-10, after the earlier reviews' must-fix items were fixed through the spec cards and rebuilt by Qwen.
The fixes it confirmed: errors are recognised by class even after the production build renames it; saves run one at a time with the newest data;
an unreadable saved file is never overwritten except by restoring a backup, which first keeps the unreadable text in planner.unreadable.json;
a missing file in a chosen folder is recognised; every record in a backup is checked; and spreadsheet rows pasted with tabs import.

## Must fix
- None

## Should fix
- Repeating task with no due date: the next date uses the UTC day, so in Australia before about 10am it comes back a day early (tasks.ts; use todayString).
- Unticking and re-ticking a repeating task adds another next copy each time (tasks.ts).
- The chosen storage place (folder or Drive) is forgotten on reload; the app starts on this browser again (App.tsx).
- The default "Tasks" list is stamped with the current time, so it can win merges against the user's rename or delete (lists.ts).
- Focus plan date errors and the 51st step throw a plain Error, so nothing is shown (focus.ts, steps.ts).
- A failed write is reported as "could not be read", and with a restore it copies good data aside (persist.ts: narrow the try to parseJson).
- After renaming a list, the name box shows the old name again (ListTools.tsx).
- A list added while tasks are still loading disappears from view until reload (PlannerApp.tsx / usePlanner.ts).
- Backups are not checked for date formats, so a hand-edited reminder can break "Download reminder" (transfer.ts).
- The spreadsheet export does not neutralise cells starting with = + - @ (formula injection) (csv.ts / transfer.ts).
- Calendar file text does not escape carriage returns or fold long lines (ics.ts).
- Google sign-in, once switched on: overlapping token requests and a closed popup never settle (googleAuth.ts).
- Restoring: no error message if the file cannot be read, the same file cannot be chosen twice, and no confirmation (TransferView.tsx).
- "Saved" can show while a later save is still queued (usePlanner.ts).
- The download link is revoked straight after the click, which some older browsers cancel (download.ts).

## Checked and fine
- Each earlier fix above; merging and deletions; tasks, My Day, Important, Planned, lists and areas; dates; paste import;
  routing; the Gemini key sent only in a header to Google; no cross-site scripting paths; the tests (253 in 44 files) pass.
