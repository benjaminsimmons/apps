# Trip planner look review

Looked at on 11 December 2026: screenshots of the trip page (top and full length), the booking form, Import and export, New trip and the phone menu, on a phone (390 by 844) and a computer (1280 by 800), in light and dark, against `spec/design/DESIGN.md` and the Planner's look.

## Must fix

None.

## Should fix

- **Fixed after the review (a Trip planner section in `spec/design/DESIGN.md`):** **DESIGN.md has no Trip planner part.** The file covers only the Planner, the app list and Privacy, so this review measured the Trip planner against the Planner layout. Add a short Trip planner section (top bar contents, trip page, booking form panel, to-do list) so the next review has something to check against.
- **Fixed after the review (stylesheet `topbar-name` test; the phone browser test checks the name is on screen):** **The phone top bar is half empty.** On a phone the bar holds only the menu button and the All apps icon, with a blank strip to the right where the Planner has its search box. Show the app name or the current trip's name there, so the bar says where you are.
- **Fixed after the review (booking form `close-top` test; the phone browser test checks Close is on the first screen):** **The booking form on a phone has no Close at the top.** It covers the whole screen with "Change booking" as its heading and no visible way back until you scroll; DESIGN.md gives the Planner's details panel a Close button. Put Close (or a back arrow) beside the heading.
- **Fixed after the review (a full-width button on a phone; stylesheet `trip` test):** **The Add booking button drops onto its own line on a phone.** It sits right-aligned under the trip name, pushing the dates down and leaving a gap beside the "11 days to go" badge. Either let it sit level with the dates, or make it a full-width button under the "Still to book" banner.
- **Fixed after the review (titles wrap; stylesheet `trip` test):** **A long booking title is cut short on a phone.** "Hotel for the last night" shows as "Hotel for the last n…" because the "To book" badge takes the room. Let the title wrap to a second line rather than truncating, as the Planner does with its facts line.
- **Fixed after the review (the quiet step-style button; stylesheet `trip-todos` test):** **The to-do Delete buttons do not match the rest.** They are grey filled blocks, the only buttons of that style in the app, and they sit slightly lower than their to-do text. A quieter text or icon button lined up with the row would match the Planner.
- **Fixed after the review (the bookings' panel and row lines; stylesheet `trip-todos` test):** **The to-do list is plain rows on the page background.** Bookings are grouped on white (dark: gray-900) panels with lines between rows; the to-dos are not, so the bottom of the page looks unfinished. Give them the same row treatment.
- **Checked, no change needed (gray-400 on the gray-900 panel; the dark-mode accessibility scan with a ticked to-do passes):** **Ticked to-dos in dark mode are faint.** The struck-through "Renew travel insurance" looks darker than the gray-400 muted colour; check it still reaches 4.5 to 1 contrast.
- **Deferred (drawing our own checkbox needs `appearance-none` and a check mark in both apps; listed in `review/usability-deferred.md`):** **The unticked checkbox in dark mode is a grey filled square.** It is the browser's own box rather than a box drawn in the app's colours; style it with the border colour so it matches the inputs.
- **No change needed (the drawer rule already has `shadow-xl`):** **The menu drawer on a phone has no shadow.** DESIGN.md allows `shadow-xl` on the drawer; the dimmed backdrop does most of the work, but the edge between drawer and backdrop is soft in light mode.

## Works well

- The top bar and side menu match the Planner: same height, line below, app name on a computer as wide as the menu, "Saved" status and the All apps icon on the right.
- The side menu follows the Planner rules: icons with names, day counts pushed right as small muted numbers, a "Trips" heading, a line between trips and the app pages, and the current page in the blue current-page colours in both modes.
- Dark mode is complete on every page looked at, with the right page, surface and border colours, and the menu drawer and booking form both follow it.
- The trip page reads at a glance: dates under the title, the "Still to book" banner in amber, bookings grouped by day with time, icon, title and booking reference in fixed columns.
- The booking form panel on a computer sits as a third column beside the list, like the Planner's details panel, and the booking being changed is highlighted in the list.
- Forms (New trip, Import and export, the booking form) stack their fields with small muted labels above, controls are a comfortable touch height, and sections are separated by space rather than boxes.
- Nothing overlaps or runs off the screen at phone width; the content stays within the 48rem column on a computer.
