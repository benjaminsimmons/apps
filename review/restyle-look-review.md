# Restyle look review

Reviewed: 2026-12-10, 26 screenshots against spec/design/DESIGN.md and spec/design/mockup.html.

## Must fix
- App list page, all four shots (light-phone-home, dark-phone-home, light-computer-home, dark-computer-home):
  the `Privacy` link sits outside the page column, flush against the left edge of the window (x = 0),
  with no padding. On a computer it is about 280px left of everything else; on a phone it touches the screen edge.
  DESIGN.md ("Layout: app list and Privacy") says the page below the bar is centred, at most 48rem wide;
  the link should sit inside that column with the same side padding as the rest of the page.

## Should fix
- Completed (all my-day and search shots): the `Completed (1)` summary shows no fold marker, so nothing says it opens.
  The mockup shows `▸ Completed (3)`. Keep the marker (or add a chevron icon) so the folded state is visible.
- Task details panel (light/dark phone-details, light/dark computer-details): `Remove from My Day`, `Delete task` and `Close`
  are all solid blue main buttons of equal weight, and `Close` wraps onto a line of its own.
  A destructive delete looks the same as a harmless close; a quieter style for `Close` (and the danger colour or a
  secondary style for `Delete task`) would match the design's "main button" role better.
- Task details panel, all four details shots: the panel's heading starts noticeably lower (about 110px) than the page `h1`
  beside it (about 90px), leaving extra empty space at the top of the panel. Align its top padding with the main area.
- Settings, computer (light/dark computer-settings): the three storage buttons (`Keep in this browser`,
  `Use a folder on this computer`, `Use Google Drive`) touch each other with no gap. On the phone they stack with only a
  hairline gap. Add the same gap the add box uses between controls.
- Settings, Planning extras (all four settings shots): the checkbox is a bare ~20px box with its text on a separate,
  small muted line underneath, not beside it. The touch target is well under DESIGN.md's 44px minimum, and in dark mode the
  unchecked box renders as a filled grey square that can read as "on". Put the label beside the box inside one
  44px-tall clickable row, and give the box the accent colour.
- Top bar, computer (all computer Planner shots): the `Planner` name is regular-weight accent blue; the mockup shows it
  semibold in the normal text colour. Minor.
- Phone details (light/dark phone-details): the panel fills the full 390px width, which is within DESIGN.md's
  "at most 28rem", but there is no visible edge or shadow showing it lies over the list. Not a defect at this width;
  worth checking at tablet widths (48rem to 64rem) where the list should show beside it.

## Matches the design
- Top bar contents per size: phone has menu button, search filling the space, All apps icon; computer has `Planner`,
  search capped at about 28rem starting at the menu's edge, `Saved`, All apps icon. App list bar has only `Apps`.
  (Stickiness cannot be judged from still screenshots; none were taken scrolled.)
- Menu: on a computer a 16rem column on the left, full height, with icons, counts pushed right as small muted numbers,
  a `Lists` heading and a line before the lower group. On a phone it is hidden until opened, then an 18rem drawer under the
  bar over a dimmed page, with the menu button turned into a close button (light/dark phone-menu-open).
- Current page highlight: `blue-50`/`blue-800` in light and `blue-950`/`blue-200` in dark, on My Day, Settings and Guide;
  no item highlighted on Search, which is right as Search is not a menu item.
- Task rows: one list on the surface colour with lines between rows, round tick on the left, title on one line, facts
  (list, My Day, `Repeats` with its icon) on a smaller muted second line, star on the right in amber (filled when important).
  The selected task takes the current-page background (computer-details shots).
- Add box: task box filling the space, `Repeat` select and `Add` button in one row, small muted labels above.
  On the phone the tasks start right under it, so the first screen is used well.
- Details panel at 1280 wide: a third column of about 22rem beside the list, list narrowed to fit, menu still open.
  On a phone it covers the list under the bar with its `Close` button visible.
- Main area: 1rem padding on the phone, content capped at 48rem and centred on a computer; `h1`, subtitle, add box, tasks in that order.
- Colours: light and dark both follow the table (gray-50/950 page, white/gray-900 surfaces, gray-600/400 muted text,
  blue-700/600 buttons with white text). All text checked by eye reads clearly; the accent buttons and muted facts
  are comfortably above 4.5:1 for these Tailwind values. No gradients or heavy shadows.
- Guide and Settings: same main area, sections separated by space rather than boxes, fields with labels above.
  No overlaps, cut-off text or elements off screen in any of the 26 shots.
