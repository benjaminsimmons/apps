import type { JSX } from 'react'
import { routeHash } from '../shared/router.ts'

/** A page while Coding with AI is off: where to turn it on ("Planner: a setting that turns on coding with AI"). */
export function CodingOff({ title, to }: { title: string; to: string }): JSX.Element {
  return (
    <section className="agents-page" aria-labelledby="view-title">
      <h1 id="view-title">{title}</h1>
      <p>Coding with AI is off. Turn it on in <a href={routeHash({ app: 'builder', view: 'settings' })}>Settings</a> to {to}.</p>
    </section>
  )
}
