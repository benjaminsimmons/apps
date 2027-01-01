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
      <p>For building software with AI agents. It turns on the Agents page, work orders and Start work, Work to approve, Stopped, Being worked on and Taken out of the queue, Let Qwen edit and Let Gemini edit, and the Gemini branch review here, and a task's stage in Planner. It is off unless you turn it on, or your file already has a work order.</p>
      {on && areas.length > 0 && (
        <fieldset className="dev-areas">
          <legend>Development areas</legend>
          <p>Start work shows only on tasks in these areas, and the runner leaves work orders on any other alone, so a sprint can hold personal tasks too. Until you untick one, every area counts and Planner shows them all. When you untick one, the areas still ticked disappear from Planner and show only here, with any sprint that has a task in them, while areas, priorities and Focus plans are on in Planner's Settings. Planner's search still finds their tasks.</p>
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
