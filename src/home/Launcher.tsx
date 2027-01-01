import type { JSX } from 'react'
import { siteUrl } from '../shared/appAddress.ts'

export interface AppInfo {
  name: string
  description: string
  href: string
}

export const APPS: AppInfo[] = [
  {
    name: 'Planner',
    description: 'To-do lists, My Day, reminders and repeating tasks. Simple enough for everyday jobs; switch on extras for bigger plans.',
    href: '#/planner/my-day',
  },
  {
    name: 'App Builder',
    description: 'For building software with AI agents, from the same tasks as Planner: start work, approve builds, plan sprints and release.',
    href: '#/builder',
  },
  {
    name: 'Trip planner',
    description: 'Every booking for a trip in one place, day by day, with a countdown to when you go and a list of what is still to book.',
    href: '#/trip',
  },
  {
    name: 'Menu planner',
    description: 'Your meals and what each one needs, a shopping list sorted by shop and aisle, a week put in order so food is eaten before its best-before date, and snacks and desserts to keep in the freezer.',
    href: '#/menu',
  },
  {
    name: 'Exercise planner',
    description: 'A library of exercises, weekly plans built from them, the sets you do each day, and your progress over time. Comes with a gentle bodyweight plan to start from.',
    href: '#/exercise',
  },
  {
    name: 'Retirement planner',
    description: 'Work out what you need to earn to retire when you want to, see what earning more or less would do, and save scenarios to compare.',
    href: '#/retirement',
  },
]

/** An app's install steps, at that app's own address: a browser installs the app whose address it is at. */
const installAddress = (href: string) => href.split('/')[1] + '/#/install'

export function Launcher(): JSX.Element {
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Apps</a>
      </header>
      <main id="main" className="page" tabIndex={-1}>
        <h1>Apps</h1>
        <p>Free apps that run in your browser and keep your data where you choose. No account, no adverts, and they work offline.</p>
        
        <ul className="app-cards">
          {APPS.map((app) => (
            <li key={app.href}>
              <h2><a href={app.href}>{app.name}</a></h2>
              <p>{app.description}</p>
              <a className="card-install" href={siteUrl(installAddress(app.href))} aria-label={'Install ' + app.name}>Install</a>
            </li>
          ))}
        </ul>
        
        <h2>How these apps work</h2>
        <ul>
          <li>Your data stays on this device, in a folder you pick, or in your own Google Drive.</li>
          <li>Each app can be installed on its own, to use like any other app, even offline: press Install on its card.</li>
          <li>AI features are optional and use your own Google Gemini key.</li>
        </ul>
        
        <footer>
          <a href="#/privacy">Privacy</a>{' · '}
          <a href="#/changes">What changed</a>{' · '}
          <a href="#/install">Install</a>
        </footer>
      </main>
    </>
  )
}
