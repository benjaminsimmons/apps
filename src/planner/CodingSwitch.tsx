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
