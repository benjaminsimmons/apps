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

## Out of scope
Saving the switch, which `SettingsPage.tsx` does through `codingWithAi` in `agentActions.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** The Coding with AI switch in Settings ("Planner: a setting that turns on coding with AI"). */
import type { JSX } from 'react'

export interface CodingSwitchProps {
  on: boolean
  onChange: (on: boolean) => void
}

/** The section: the switch, and what it shows. */
export function CodingSwitch({ on, onChange }: CodingSwitchProps): JSX.Element {
  return (
    <section aria-labelledby="coding-title">
      <h2 id="coding-title">Coding with AI</h2>
      <div className="check">
        <input type="checkbox" id="coding-with-ai" checked={on} onChange={(e) => onChange(e.target.checked)} />
        <label htmlFor="coding-with-ai">Turn on coding with AI</label>
      </div>
      <p>For building software with AI agents. It shows the Agents page, work orders and Start work, Work to approve on the waiting page, Let Qwen edit and Let Gemini edit, and the Gemini branch review. It is off unless you turn it on, or your file already has a work order.</p>
    </section>
  )
}
```
