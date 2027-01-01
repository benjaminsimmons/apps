import type { JSX } from 'react'
import { APP_NAMES } from '../shared/appAddress.ts'

/** `app`: the app whose own address the page is at, which is the one the steps install; '' at the app list. */
export function InstallPage({ app = '' }: { app?: string }): JSX.Element {
  const name = app === '' ? '' : APP_NAMES[app]
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Apps</a>
      </header>
      <main id="main" className="page" tabIndex={-1}>
        <section aria-labelledby="view-title">
          <h1 id="view-title">{name === '' ? 'Install as an app' : 'Install ' + name}</h1>
          <p>
            {name === '' ? <a href="#/">Back to all apps</a> : <a href={'#/' + app}>{'Back to ' + name}</a>}
          </p>
          <p>Installing puts an app on your home screen or in your list of apps, with its own icon. It opens in its own window and works without the internet, except for Gemini and, in some browsers, speaking tasks or best-before dates. With Google Drive, changes are kept on the device and sent when the internet is back.</p>
        </section>
        <section>
          <h2>Each app installs on its own</h2>
          <p>{name === ''
            ? 'In the list of all the apps, press Install on the card of the app you want, then follow the steps below.'
            : 'Follow the steps below on this page to install ' + name + '. For another app, press Install on its card in the list of all the apps.'}</p>
          <p>Each icon opens straight into its own app. Do not install the list of all the apps: it would stand in the way of the others.</p>
          <p>The test version installs separately, with (test) after its name, so it never mixes with the main version.</p>
          <p>If you installed any of these apps before January 2027, remove them first, then install the ones you want again. Until then an old one can open the others inside it. Removing the icon does not touch data in Google Drive or a folder. When Chrome or Edge asks, do not tick the box that also clears data: it clears what every app keeps in this browser.</p>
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
          <p>An app added this way keeps its own data, apart from Safari and the other apps, so choose where it saves in its Settings. Choose Google Drive in each one for them to show the same things: Planner and App Builder need it to share their tasks.</p>
        </section>
        <section>
          <h2>Safari on a Mac</h2>
          <p>Open the File menu and choose Add to Dock. An app added this way keeps its own data, apart from Safari and the other apps, so choose where it saves in its Settings. Choose Google Drive in each one for them to show the same things: Planner and App Builder need it to share their tasks.</p>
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
