# Restyle look review

Reviewed: 2026-12-10, second round, 26 screenshots against spec/design/DESIGN.md and spec/design/mockup.html.

## Must fix
None.

## Should fix
- Completed (all my-day and search shots): the `Completed (1)` summary still shows no fold marker, so nothing says it opens.
  The mockup shows `▸ Completed (3)`. Keep the marker (or add a chevron icon) so the folded state is visible.
- Task details panel (all four details shots): `Remove from My Day`, `Delete task` and `Close` are still solid blue main
  buttons of equal weight, and `Close` still wraps onto a line of its own, at 1280 and on the phone.
  A destructive delete looks the same as a harmless close; give `Close` a quieter style and `Delete task` the danger
  colour or a secondary style.
- Task details panel (all four details shots): the `Task details` heading still starts lower (about 110px) than the page
  `h1` beside it (about 97px), leaving extra empty space at the top of the panel; on the phone that is about 50px of blank
  space under the bar on the first screen. Align its top padding with the main area.
- Settings, storage buttons: on a computer `Keep in this browser`, `Use a folder on this computer` and `Use Google Drive`
  still touch each other with no gap; on the phone they stack with only a hairline gap. The `Save key` button also sits
  directly against the Gemini key box above it, in all four settings shots. Add the same gap the add box uses between controls.
- Settings, Planning extras (all four settings shots): the checkbox is still a bare ~20px box with its text on a separate,
  small muted line underneath. The touch target is well under DESIGN.md's 44px minimum, and in dark mode the unchecked box
  is a filled grey square that can read as "on". Put the label beside the box in one 44px-tall clickable row, and give the
  box the accent colour.
- App list page (all four home shots): the `Privacy` link now sits in the column but directly under the last bullet, with
  no space above it, so it reads as part of the list. Give it the same space the page puts between sections.
- Phone details (light and dark phone-details): the panel fills the full 390px width, which is within DESIGN.md's
  "at most 28rem", so no edge or shadow shows that it lies over the list. Not a defect at this width; worth checking at
  tablet widths (48rem to 64rem), where the list should show beside the panel with its `shadow-xl`.

## Fixed since the first round
- `Privacy` link on the app list page: now inside the centred page column, lined up with the heading and text above it
  (16px from the edge on the phone, at the column's left edge of 280px on a computer), in light and dark.
- Top bar, computer: the `Planner` name is now semibold in the normal text colour, as the mockup shows, rather than
  regular-weight accent blue.

## Matches the design
- Top bar per size: phone has menu button, search filling the space, All apps icon; computer has `Planner` as wide as the
  menu, search capped at about 28rem, `Saved`, All apps icon. The app list bar has only `Apps`.
- Menu: on a computer a 16rem column on the left, full height, with icons, counts pushed right as small muted numbers,
  a `Lists` heading and a line before the lower group. On a phone it is hidden until opened, then an 18rem drawer under the
  bar over a dimmed page, with the menu button turned into a close button (light and dark phone-menu-open).
- Current page highlight on My Day, Settings and Guide in both modes, with the design's blue background and text;
  nothing highlighted on Search, which is right because Search is not a menu item.
- Task rows: one list on the surface colour with lines between rows, round tick left, title on one line, facts
  (list, My Day, `Repeats` with its icon) on a smaller muted second line, amber star on the right (filled when important).
  The selected task takes the current-page background (computer details shots).
- Add box: task box filling the space, `Repeat` select and `Add` button in one row with small muted labels above; on the
  phone the tasks start right under it, so the first screen is used well.
- Details panel at 1280: a third column of about 22rem beside the list, list narrowed to fit, menu still open.
  On a phone it covers the list under the bar.
- Colours and contrast: light and dark follow the table (gray-50/950 page, white/gray-900 surfaces, gray-600/400 muted
  text, blue-700/600 buttons with white text, amber stars). All of these Tailwind pairs are above 4.5:1, and every text in
  the 26 shots reads clearly. No gradients or heavy shadows.
- Guide, Settings and the app list use the same centred main area, sections separated by space, labels above fields.
  No overlaps, cut-off text or elements off screen in any of the 26 shots.
