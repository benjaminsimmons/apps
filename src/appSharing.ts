/** The apps one person can share with another through Google Drive, and the sharing each one uses. */
import { sharingApi, type SharingApi, type SharingDeps } from './shared/sharing.ts'
import { DATA_FILE as EXERCISE_FILE } from './exercise/persist.ts'
import { DATA_FILE as MENU_FILE } from './menu/persist.ts'
import { DATA_FILE as PLANNER_FILE } from './planner/persist.ts'
import { DATA_FILE as RETIREMENT_FILE } from './retirement/persist.ts'
import { DATA_FILE as TRIP_FILE } from './trip/persist.ts'

export type SharedApp = 'planner' | 'menu' | 'exercise' | 'trip' | 'retirement'
export type AppSharing = Record<SharedApp, SharingApi>

/** What every app's sharing has in common. */
export type SharingBase = Pick<SharingDeps, 'drive' | 'store' | 'prefix' | 'base' | 'pick'>

export function appSharing(common: SharingBase): AppSharing {
  return {
    planner: sharingApi({ ...common, file: PLANNER_FILE, app: 'planner', appName: 'Planner' }),
    menu: sharingApi({ ...common, file: MENU_FILE, app: 'menu', appName: 'Menu planner' }),
    exercise: sharingApi({ ...common, file: EXERCISE_FILE, app: 'exercise', appName: 'Exercise planner' }),
    trip: sharingApi({ ...common, file: TRIP_FILE, app: 'trip', appName: 'Trip planner' }),
    retirement: sharingApi({ ...common, file: RETIREMENT_FILE, app: 'retirement', appName: 'Retirement planner' }),
  }
}
