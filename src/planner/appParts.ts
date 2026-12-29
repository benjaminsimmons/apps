/** What another app adds to Planner's frame ("Planner: move the app building screens into their own app that uses the
 * same tasks file"). App Builder (`src/builder/`) shows the same file, lists, search and task details as Planner, and
 * hands in its own menu, pages and task tools here. With no parts the frame is Planner itself, which never imports them. */
import { createContext, useContext, type ComponentType, type ReactNode } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { FetchLike } from '../shared/driveStore.ts'
import type { Route } from '../shared/router.ts'
import type { Actions } from './actions.ts'
import type { SidebarProps } from './Sidebar.tsx'
import type { FocusPlan, PlannerData, Task } from './types.ts'

/** What a page of the other app is given. */
export interface PartsPageProps {
  data: PlannerData
  store: TextStore
  actions: Actions
  route: Route
  go: (hash: string) => void
  /** Opens a task's details over the page. */
  onOpen: (taskId: string) => void
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  onUseDrive: (() => void) | null
  geminiKey: string
  onGeminiKey: (key: string, keep?: boolean) => void
}

export interface PartsTaskProps {
  task: Task
  data: PlannerData
  actions: Actions
  geminiKey: string
  fetchFn: FetchLike
  /** Adds text after the task's notes; false when it could not be saved. */
  addNotes: (text: string) => boolean
}

export interface AppParts {
  /** The app's name in the address, such as `builder`. */
  app: string
  /** The app's name on the page. */
  name: string
  /** The page it opens on. */
  home: string
  /** Its own pages, by their name in the address. */
  pages: Record<string, (props: PartsPageProps) => ReactNode>
  /** The pages of Planner's it also shows. */
  shares: string[]
  Menu: ComponentType<SidebarProps>
  /** Shown in a task's details, above its steps. */
  TaskTools: ComponentType<PartsTaskProps>
  /** Shown in a task's details, after its fields. */
  TaskWork: ComponentType<{ task: Task; data: PlannerData }>
  /** Shown on each open Focus plan. */
  PlanTools: ComponentType<{ plan: FocusPlan; data: PlannerData; actions: Actions }>
}

export const PartsContext = createContext<AppParts | null>(null)

/** The app shown, for the addresses of links that stay in it: `planner`, or the other app's. */
export function useAppName(): string {
  return useContext(PartsContext)?.app ?? 'planner'
}

/** The app shown and the page it opens on. */
export function useHome(): { app: string; home: string } {
  const parts = useContext(PartsContext)
  return parts === null ? { app: 'planner', home: 'my-day' } : { app: parts.app, home: parts.home }
}
