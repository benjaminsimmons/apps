/** The apps one person can share with another through Google Drive, and the sharing each one uses. */
import type { TextStore } from './shared/storage.ts'
import { sharingApi, type SharingApi, type SharingDeps } from './shared/sharing.ts'
import * as menu from './menu/persist.ts'
import * as retirement from './retirement/persist.ts'
import * as trip from './trip/persist.ts'

export type SharedApp = 'menu' | 'trip' | 'retirement'
export type AppSharing = Record<SharedApp, SharingApi>

/** What every app's sharing has in common. */
export type SharingBase = Pick<SharingDeps, 'drive' | 'store' | 'prefix' | 'base' | 'pick'>

/** `own` is where the person's own files are saved, each saved once before it is shared back. */
export function appSharing(common: SharingBase, own: TextStore): AppSharing {
  return {
    menu: sharingApi({ ...common, file: menu.DATA_FILE, app: 'menu', appName: 'Menu planner', saveOwn: async () => { await menu.saveData(own, await menu.loadData(own)) } }),
    trip: sharingApi({ ...common, file: trip.DATA_FILE, app: 'trip', appName: 'Trip planner', saveOwn: async () => { await trip.saveData(own, await trip.loadData(own)) } }),
    retirement: sharingApi({ ...common, file: retirement.DATA_FILE, app: 'retirement', appName: 'Retirement planner', saveOwn: async () => { await retirement.saveData(own, await retirement.loadData(own)) } }),
  }
}
