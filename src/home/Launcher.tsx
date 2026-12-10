import type { JSX } from 'react'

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
]

export function Launcher(): JSX.Element {
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Apps</a>
      </header>
      <main id="main" className="page">
        <h1>Apps</h1>
        <p>Free apps that run in your browser and keep your data where you choose. No account, no adverts, and they work offline.</p>
        
        <ul className="app-cards">
          {APPS.map((app) => (
            <li key={app.name}>
              <h2><a href={app.href}>{app.name}</a></h2>
              <p>{app.description}</p>
            </li>
          ))}
        </ul>
        
        <h2>How these apps work</h2>
        <ul>
          <li>Your data stays on this device, in a folder you pick, or in your own Google Drive.</li>
          <li>Add an app to your home screen to use it like any other app, even offline.</li>
          <li>AI features are optional and use your own Google Gemini key.</li>
        </ul>
        
        <footer>
          <a href="#/privacy">Privacy</a>
        </footer>
      </main>
    </>
  )
}
