import { useState, type JSX } from 'react'
import { CHANGE_FILTER_LABELS, CHANGE_FILTERS, LINE_NAMES, LINES, releasesFor, type ChangeFilter, type Release } from '../shared/changelog.ts'
import { whenText } from '../shared/version.ts'

export interface ChangeLogPageProps {
  /** True in the test version (`EDITION.test`). */
  test: boolean
  releases: Release[]
  /** Where each change's task opens, by the task's title: only the tasks in this person's own Planner. */
  taskLinks?: Map<string, string>
}

export const CHANGES_MAIN_INTRO = 'What is new in each version of the apps, newest first. The version number is at the foot of every page.'
export const CHANGES_TEST_INTRO = 'What is new in each version, newest first, for both the test version and the main version. The version number is at the foot of every page.'
export const CHANGES_NONE = 'No changes listed for this app yet.'

export function ChangeLogPage(props: ChangeLogPageProps): JSX.Element {
  const [app, setApp] = useState<ChangeFilter>('all')
  const shown = releasesFor(props.releases, props.test, app)
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Apps</a>
      </header>
      <main id="main" className="page" tabIndex={-1}>
        <section aria-labelledby="view-title">
          <h1 id="view-title">What changed</h1>
          <p>{props.test ? CHANGES_TEST_INTRO : CHANGES_MAIN_INTRO}</p>
          <p>
            <a href="#/">Back to all apps</a>
          </p>
          <div className="field">
            <label htmlFor="changes-app">Show changes for</label>
            <select id="changes-app" value={app} onChange={(e) => setApp(e.target.value as ChangeFilter)}>
              {CHANGE_FILTERS.map((a) => (
                <option key={a} value={a}>{CHANGE_FILTER_LABELS[a]}</option>
              ))}
            </select>
          </div>
        </section>
        {shown.length === 0 ? (
          <p className="empty">{CHANGES_NONE}</p>
        ) : (
          shown.map((r) => (
            <section key={r.edition + '-' + r.build}>
              <h2>{whenText(r.time) + ': ' + LINES.filter((l) => r.versions[l] !== undefined && (app === 'all' || r.changes.some((c) => c.app === l))).map((l) => LINE_NAMES[l] + ' ' + r.versions[l]).join(', ')}</h2>
              <p className="hint">{(props.test ? (r.edition === 'test' ? 'Test version · ' : 'Main version · ') : '') + 'Build ' + r.build}</p>
              <ul>
                {r.changes.map((c, i) => (
                  <li key={i}>{(app === 'all' && c.app !== 'platform' ? LINE_NAMES[c.app] + ': ' : '') + c.text}{c.task !== undefined && props.taskLinks?.has(c.task) === true && <>{' '}<a href={props.taskLinks.get(c.task)} aria-label={'Task: ' + c.task}>Task</a></>}</li>
                ))}
              </ul>
            </section>
          ))
        )}
      </main>
    </>
  )
}
