# Trip planner code review

Reviewed on 11 December 2026: the `src` changes on branch planner-usability-and-trip against planner-tailwind-restyle, mainly the new Trip planner files in `src/trip/`, the changed Planner files (`DetailPanel.tsx`, `PlannerApp.tsx`, `transfer.ts`, `actions.ts`) and `src/App.tsx`.

## Must fix

- **Fixed after the review (by-id rule and test in the trips and bookings cards, rebuilt 11 December 04:53):** **Changing or deleting a trip or booking can hit the wrong record once anything has been deleted.**
  `src/trip/bookings.ts` lines 85-87 and 119-123 (change a booking), lines 132-142 (delete a booking),
  `src/trip/trips.ts` lines 57-64 (change a trip) and 78-88 (delete a trip).
  Each function finds the record's position in the list of *live* records, then writes to that position in the *full* list, which still holds deleted records.
  Reproduced with the real functions: bookings X (deleted), Y, Z. Changing Z's title to "Z2" overwrote Y with Z's details (Y's own details are gone, Z is unchanged).
  Deleting Z then deleted Y instead.
  With trips A (deleted) and B, renaming B wrote the new name onto the deleted trip A and left B unchanged.
  Deleting a trip in that state marks the wrong trip deleted but still deletes the right trip's bookings and to-dos.
  This is silent data loss in everyday use, as soon as a user has deleted one booking or trip. Look the record up by id in the full list (as `toggleTodo` and `deleteTodo` already do).

- **Fixed after the review (save-replace, replace-unreadable and restore-replaces rules and tests in the Trip saving, data hook and actions cards, plus a browser test; rebuilt 11 December 05:34):** **Restoring a backup cannot fix an unreadable trips file, which is the recovery the app tells the user to do.**
  `src/trip/persist.ts` lines 23-30 and `src/trip/useTrips.ts` line 22.
  When `trip.json` cannot be read, the app says "Restore a backup from Import and export".
  But every save first re-reads the stored file and, when it will not parse, refuses to write (`SAVE_BLOCKED`), restore included.
  So the restore appears to work, the page then says the change could not be saved, and on reload the restored trips are gone.
  The Planner has a `replaceUnreadable` path for exactly this; Trip needs the same for restore.

- **Fixed after the review (restore-wins rule and test in the Trip actions card, rebuilt 11 December 04:56):** **Restore does not bring back trips changed or deleted after the backup was taken, yet reports success.**
  `src/trip/actions.ts` line 73 merges the backup with the newer record winning, so a trip deleted here after the backup stays deleted, and later edits are kept over the backup.
  The page promises "Every trip in the backup comes back as it was" and the status says "Backup restored: N trips", counting trips that did not come back.
  Recovering a deleted trip is the main reason to restore. The Planner's restore was changed on this branch to make the backup win (`restoreData` in `src/planner/transfer.ts`); Trip should match.

## Should fix

- **Fixed after the review (the page stays on Import and export; Trip page `transfer-page` test and the import browser test):** **The "Backup restored" and "Trip imported" confirmations are never seen in the real app.**
  `src/trip/TripApp.tsx` lines 114-116 and 121-123 navigate away straight after a successful restore or import, which unmounts the Import and export page and its status line. The tests pass only because `go` is a mock there.
  Either stay on the page or show the confirmation on the page the user lands on.

- **Fixed after the review (import `shape-null` test):** **An import with a `null` entry in `bookings` fails silently.**
  `src/trip/importFile.ts` line 64: `typeof null` is `'object'`, so the check passes and line 70 throws a plain `TypeError`, which `run` re-throws.
  The click does nothing visible and only the console shows an error. Treat a non-object or `null` entry as a bad import.

- **Fixed after the review (bookings already there are skipped; import `no-repeats` test):** **Importing the same trip twice duplicates every booking.**
  `src/trip/importFile.ts` lines 41-55 reuse an existing trip with the same name and dates, then add all bookings again with new ids.
  Pasting Claude's answer a second time (or after a small correction) doubles the trip's bookings. Skip bookings that already match on type, title, date and time, or say clearly that they will be added again.

- **Fixed after the review (booking form `close-blank` test):** **Closing a changed booking with its title cleared throws the changes away without a word.**
  `src/trip/BookingForm.tsx` line 34: when the title is blank the form closes without saving, even if other fields were edited. Show the "Give the booking a title" message instead.

## Works well

- The Gemini key is sent only in the `x-goog-api-key` header of the request to `generativelanguage.googleapis.com` (`src/shared/gemini.ts`), never in a URL, a log or a stored record. The pasted email goes only into that request's prompt.
- The "Open Claude" link carries only the fixed prompt text, with no user data.
- Gemini failures now give clear messages (no connection, key refused, busy), and a reply with nothing usable is rejected rather than half-filling the form (`src/trip/emailRead.ts`).
- Backup parsing checks every field of every trip, booking and to-do before anything is merged, and all validation errors arrive as user-facing messages.
- Saving merges with what is already stored and refuses to write over an unreadable file, so a bad load cannot wipe saved trips; saves are queued so they cannot overtake each other.
- Deleting a trip also marks its bookings and to-dos deleted, so nothing is left orphaned.
- Forms and controls are properly labelled: every input has a `<label>`, the delete-to-do buttons name their item, the menu button has `aria-expanded` and `aria-controls`, and errors use `role="alert"` with statuses using `role="status"`.
