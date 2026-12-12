import { useState, type JSX } from 'react'
import { CHANGE_APP_LABELS, CHANGE_APPS, releaseDay, releasesFor, type ChangeApp, type Release } from '../shared/changelog.ts'

export interface ChangeLogPageProps {
  /** True in the test version (`EDITION.test`). */
  test: boolean
  releases: Release[]
}

export const CHANGES_MAIN_INTRO = 'What is new in each version of the apps, newest first. The version number is at the foot of every page.'
export const CHANGES_TEST_INTRO = 'What is new in each version, newest first, for both the test version and the main version. The version number is at the foot of every page.'
export const CHANGES_NONE = 'No changes listed for this app yet.'

export function ChangeLogPage(props: ChangeLogPageProps): JSX.Element {
  const [app, setApp] = useState<ChangeApp>('all')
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
            <select id="changes-app" value={app} onChange={(e) => setApp(e.target.value as ChangeApp)}>
              {CHANGE_APPS.map((a) => (
                <option key={a} value={a}>{CHANGE_APP_LABELS[a]}</option>
              ))}
            </select>
          </div>
        </section>
        {shown.length === 0 ? (
          <p className="empty">{CHANGES_NONE}</p>
        ) : (
          shown.map((r) => (
            <section key={r.edition + '-' + r.version}>
              <h2>{'Version ' + r.version + ', ' + releaseDay(r.date)}</h2>
              {props.test && <p className="hint">{r.edition === 'test' ? 'Test version' : 'Main version'}</p>}
              <ul>
                {r.changes.map((c, i) => (
                  <li key={i}>{(app === 'all' && c.app !== 'all' ? CHANGE_APP_LABELS[c.app] + ': ' : '') + c.text}</li>
                ))}
              </ul>
            </section>
          ))
        )}
      </main>
    </>
  )
}
