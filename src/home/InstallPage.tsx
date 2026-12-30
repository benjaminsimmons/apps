import type { JSX } from 'react'

export function InstallPage(): JSX.Element {
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Apps</a>
      </header>
      <main id="main" className="page" tabIndex={-1}>
        <section aria-labelledby="view-title">
          <h1 id="view-title">Install as an app</h1>
          <p>
            <a href="#/">Back to all apps</a>
          </p>
          <p>Installing puts an app on your home screen or in your list of apps, with its own icon. It opens in its own window and works without the internet, except for Gemini and, in some browsers, speaking tasks or best-before dates. With Google Drive, changes are kept on the device and sent when the internet is back.</p>
        </section>
        <section>
          <h2>Each app installs on its own</h2>
          <p>Open the app you want first, for example the Menu planner, then install it. Its icon opens straight into that app. Do the same for each app you use. Installing from the app list gives one icon for all the apps.</p>
          <p>The test version installs separately, with (test) after its name, so it never mixes with the main version.</p>
        </section>
        <section>
          <h2>Chrome or Edge on a computer</h2>
          <p>In Chrome, press the install button at the right of the address bar. If you cannot see it, open the menu (three dots), then Cast, save and share, then Install page as app.</p>
          <p>In Edge, open the menu (three dots), then Apps, then Install this site as an app.</p>
        </section>
        <section>
          <h2>Android phone</h2>
          <p>In Chrome, open the menu (three dots), press Add to home screen, then Install.</p>
        </section>
        <section>
          <h2>iPhone or iPad</h2>
          <p>In Safari, press the Share button, then Add to Home Screen, then Add. Notifications on an iPhone work only from there.</p>
        </section>
        <section>
          <h2>Safari on a Mac</h2>
          <p>Open the File menu and choose Add to Dock.</p>
        </section>
        <section>
          <h2>Firefox</h2>
          <p>Firefox on a computer cannot install apps from a website. Use Chrome, Edge or Safari instead. On an Android phone, open Firefox's menu and press Add to home screen.</p>
        </section>
        <section>
          <h2>Updates</h2>
          <p>A new version downloads by itself. When it is ready, a notice at the top of any page says so, in the browser too: press Reload to start using it.</p>
        </section>
      </main>
    </>
  )
}
