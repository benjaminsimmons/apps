# planner CodingSwitch.tsx

**File:** `src/planner/CodingSwitch.tsx`
**Tests:** `tests/planner-CodingSwitch.test.tsx`
**Depends on:** none

## Purpose
The Coding with AI section of Settings: its switch, and what the switch shows ("Planner: a setting that turns on coding with AI").

## Interface
```ts
import type { JSX } from 'react'
export interface CodingSwitchProps { on: boolean; onChange: (on: boolean) => void }
export function CodingSwitch(props: CodingSwitchProps): JSX.Element
```

## Rules
- **section**: a `section` labelled by its `h2`, id `coding-title`, "Coding with AI".
- **switch**: a checkbox, id `coding-with-ai`, in a `div.check` with its label "Turn on coding with AI"; checked when `on`, and a change calls `onChange` with whether it is now checked.
- **what**: a paragraph: "For building software with AI agents. It shows the Agents page, work orders and Start work, Work to approve on the waiting page, Let Qwen edit and Let Gemini edit, and the Gemini branch review. It is off unless you turn it on, or your file already has a work order."
- **dev-areas**: while on and given areas, a "Development areas" group has a box per area, all ticked until a choice is made; ticking or unticking one calls `onDevAreas` with the areas ticked ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner").

## Out of scope
Saving the switch, which `SettingsPage.tsx` does through `codingWithAi` in `agentActions.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** The Coding with AI switch in Settings ("Planner: a setting that turns on coding with AI"), and, while it is on, which
 * areas are development work ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner"). */
import type { JSX } from 'react'

export interface CodingSwitchProps {
  on: boolean
  onChange: (on: boolean) => void
  /** The areas to choose from; none shows no choice. */
  areas?: { id: string; name: string }[]
  /** The development areas chosen, or undefined when none were chosen yet (every area counts). */
  devAreas?: string[]
  onDevAreas?: (areaIds: string[]) => void
}

/** The section: the switch, what it shows, and while on, a box for each area that is development work. */
export function CodingSwitch({ on, onChange, areas = [], devAreas, onDevAreas }: CodingSwitchProps): JSX.Element {
  const chosen = devAreas ?? areas.map((a) => a.id)
  const toggle = (id: string, ticked: boolean) => onDevAreas?.(ticked ? [...chosen, id] : chosen.filter((a) => a !== id))
  return (
    <section aria-labelledby="coding-title">
      <h2 id="coding-title">Coding with AI</h2>
      <div className="check">
        <input type="checkbox" id="coding-with-ai" checked={on} onChange={(e) => onChange(e.target.checked)} />
        <label htmlFor="coding-with-ai">Turn on coding with AI</label>
      </div>
      <p>For building software with AI agents. It shows the Agents page, work orders and Start work, Work to approve on the waiting page, Let Qwen edit and Let Gemini edit, and the Gemini branch review. It is off unless you turn it on, or your file already has a work order.</p>
      {on && areas.length > 0 && (
        <fieldset className="dev-areas">
          <legend>Development areas</legend>
          <p>Start work shows only on tasks in these areas, and the runner leaves work orders on any other alone, so a sprint can hold personal tasks too. Until you choose, every area counts.</p>
          {areas.map((a) => (
            <div className="check" key={a.id}>
              <input type="checkbox" id={'dev-area-' + a.id} checked={chosen.includes(a.id)} onChange={(e) => toggle(a.id, e.target.checked)} />
              <label htmlFor={'dev-area-' + a.id}>{a.name}</label>
            </div>
          ))}
        </fieldset>
      )}
    </section>
  )
}
```
