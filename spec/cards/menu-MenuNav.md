# menu MenuNav.tsx

**File:** `src/menu/MenuNav.tsx`
**Tests:** `tests/menu-MenuNav.test.tsx`
**Depends on:** `src/shared/Icon.tsx`

## Purpose
The Menu planner's side menu: this week, picking meals, the shopping list, best-before dates, the meals and
takeaways nearby, then the other pages. On a phone it slides in as a drawer, the same as the other apps'.

## Interface
```ts
import type { JSX } from 'react'

export interface MenuNavProps {
  /** How many meals are picked this week. */
  picked: number
  /** How many meals there are. */
  meals: number
  /** Which page is shown: 'week', 'pick', 'shopping', 'receipt', 'extras', 'dates', 'meals', 'takeaways', 'bulk', 'transfer', 'settings', 'guide' or 'how-it-works'. */
  current: string
  /** Called when any link is clicked, so the phone drawer can close. */
  onPick?: () => void
  /** Hides the menu on a computer; no Hide menu button when not given. */
  onHide?: () => void
}

export function MenuNav(props: MenuNavProps): JSX.Element
```

## Rules
- **nav**: everything is inside `<nav id="menu-nav" className="sidebar" aria-label="Menu planner">`.
- **views**: first `<ul className="views">` with links, in this order: `This week` (`href` `'#/menu'`, icon `sun`, page `week`), `Pick meals` (`'#/menu/pick'`, icon `target`, page `pick`, count `picked + '/7'`), `Shopping list` (`'#/menu/shopping'`, icon `list`, page `shopping`), `Scan a receipt` (see receipt), `Extra items` (`'#/menu/extras'`, icon `plus`, page `extras`), `Best-before dates` (`'#/menu/dates'`, icon `calendar`, page `dates`), `Meals` (`'#/menu/meals'`, icon `star`, page `meals`, count `String(meals)`) and `Takeaways nearby` (see takeaways).
- **more-links**: then `<ul className="more">` with links, in this order: `Change meals in bulk` (`'#/menu/bulk'`, icon `wand`, page `bulk`), `Import and export` (`'#/menu/transfer'`, icon `swap`, page `transfer`), `Settings` (`'#/menu/settings'`, icon `settings`), `Guide` (`'#/menu/guide'`, icon `book`), `How it works` (`'#/menu/how-it-works'`, icon `info`), and `All apps` (`'#/'`, icon `apps`, never current).
- **link-shape**: every link holds an `<Icon>`, then `<span className="name">` with its name, then `<span className="count">` for the two links with a count only. Every link sits in its own `<li>`; each `<ul>` holds only `<li>` elements.
- **current**: the link for the page named by `current` has `aria-current="page"`; no other link does.
- **pick**: clicking any link calls `onPick()` when it is given, and still follows the link.
- **hide-button**: when `onHide` is given, the nav starts with `<button type="button" className="nav-hide secondary" aria-controls="menu-nav" aria-expanded="true">` reading `Hide menu`, before `ul.views`, which calls `onHide()`. Without `onHide` there is no button. The stylesheet shows it only on a computer ("Menu planner: collapse and show the left panel").
- **receipt**: after Shopping list, `item('receipt', '#/menu/receipt', 'ticket', 'Scan a receipt')` ("Menu planner: scan a supermarket receipt to load ingredients").
- **takeaways**: after Meals, the last link in `ul.views`, `item('takeaways', '#/menu/takeaways', 'pin', 'Takeaways nearby')`, with no count ("Menu planner: ask Gemini for takeaways nearby").

## Shape
```tsx
import type { JSX } from 'react'
import { Icon, type IconName } from '../shared/Icon.tsx'

export function MenuNav(props: MenuNavProps): JSX.Element {
  const item = (page: string, href: string, icon: IconName, name: string, count?: string) => (
    <li key={page}>
      <a href={href} aria-current={props.current === page ? 'page' : undefined} onClick={() => { if (props.onPick) props.onPick() }}>
        <Icon name={icon} />
        <span className="name">{name}</span>
        {count !== undefined && <span className="count">{count}</span>}
      </a>
    </li>
  )
  return (
    <nav id="menu-nav" className="sidebar" aria-label="Menu planner">
      <ul className="views">
        {item('week', '#/menu', 'sun', 'This week')}
        {item('pick', '#/menu/pick', 'target', 'Pick meals', props.picked + '/7')}
        {item('shopping', '#/menu/shopping', 'list', 'Shopping list')}
        {item('receipt', '#/menu/receipt', 'ticket', 'Scan a receipt')}
        {item('extras', '#/menu/extras', 'plus', 'Extra items')}
        {item('dates', '#/menu/dates', 'calendar', 'Best-before dates')}
        {item('meals', '#/menu/meals', 'star', 'Meals', String(props.meals))}
        {item('takeaways', '#/menu/takeaways', 'pin', 'Takeaways nearby')}
      </ul>
      <ul className="more">
        {item('bulk', '#/menu/bulk', 'wand', 'Change meals in bulk')}
        {item('transfer', '#/menu/transfer', 'swap', 'Import and export')}
        {item('settings', '#/menu/settings', 'settings', 'Settings')}
        {item('guide', '#/menu/guide', 'book', 'Guide')}
        {item('how-it-works', '#/menu/how-it-works', 'info', 'How it works')}
        {item('all-apps', '#/', 'apps', 'All apps')}
      </ul>
    </nav>
  )
}
```
The hide button (see hide-button) goes before `ul.views`.

## Out of scope
Opening and closing the drawer (the page does that).

## Exact code
Written against the current file; not yet run in a scratch copy. A block that does not match leaves the file as it was.

```
<<<<<<< SEARCH
  /** Which page is shown: 'week', 'pick', 'shopping', 'dates', 'meals', 'transfer', 'settings', 'guide' or 'how-it-works'. */
=======
  /** Which page is shown: 'week', 'pick', 'shopping', 'receipt', 'extras', 'dates', 'meals', 'takeaways', 'bulk', 'transfer', 'settings', 'guide' or 'how-it-works'. */
>>>>>>> REPLACE
<<<<<<< SEARCH
        {item('meals', '#/menu/meals', 'star', 'Meals', String(props.meals))}
=======
        {item('meals', '#/menu/meals', 'star', 'Meals', String(props.meals))}
        {item('takeaways', '#/menu/takeaways', 'pin', 'Takeaways nearby')}
>>>>>>> REPLACE
```
