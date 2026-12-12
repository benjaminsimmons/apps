import type { JSX } from 'react'

export function PrivacyPage(): JSX.Element {
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Apps</a>
      </header>
      <main id="main" className="page" tabIndex={-1}>
        <section aria-labelledby="view-title">
          <h1 id="view-title">Privacy</h1>
          <p>
            <a href="#/">Back to all apps</a>
          </p>
        </section>
        <section>
          <h2>What we collect</h2>
          <p>We collect nothing. There are no accounts, no tracking, and no advertising.</p>
        </section>
        <section>
          <h2>Where your data is</h2>
          <p>Your data lives in your browser, in a folder you choose, or in your own Google Drive. We cannot see it.</p>
        </section>
        <section>
          <h2>Google</h2>
          <p>If you use Google Drive or a Gemini key, Google's own privacy terms apply to what is sent to Google.</p>
        </section>
        <section>
          <h2>Claude</h2>
          <p>If you ask Claude to use the apps, Anthropic's terms apply to what Claude reads.</p>
        </section>
        <section>
          <h2>Removing your data</h2>
          <p>Clear this site's data in your browser settings, and delete the Planner file from your folder or Drive.</p>
        </section>
      </main>
    </>
  )
}
