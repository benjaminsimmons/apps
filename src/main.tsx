import './styles.css'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { nav } from './appConfig.ts'
import { keepAddress } from './keepAddress.ts'
import { workerRegister } from './registerWorker.ts'
import { addressFor, placeOf } from './shared/appAddress.ts'
import { startUpdates } from './shared/pwaUpdate.ts'

const belongs = (hash: string) => addressFor(window.location.pathname, hash) === null

const rootElement = document.getElementById('root')
if (rootElement && keepAddress(window, nav.replace)) {
  const register = () => startUpdates(workerRegister(placeOf(window.location.pathname).root, navigator.serviceWorker, () => window.location.reload()))
  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register)
  createRoot(rootElement).render(<App belongs={belongs} />)
}
