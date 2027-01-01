import { useEffect, useState } from 'react'
import type { Release } from './shared/changelog.ts'
import { routeHash } from './shared/router.ts'
import type { TextStore } from './shared/storage.ts'
import { DATA_FILE } from './planner/persist.ts'
import { parseJson } from './planner/transfer.ts'

const NONE = new Map<string, string>()

/** Where each task the change log names opens, for the tasks in this person's own Planner ("Planner: release notes link to
 * their tasks"). Nobody else has those tasks, so they see no link. Read only while the change log is `open`. */
export function useTaskLinks(store: TextStore, releases: Release[], open: boolean): Map<string, string> {
  const [links, setLinks] = useState(NONE)
  useEffect(() => {
    const named = new Set(releases.flatMap((r) => r.changes.flatMap((c) => (c.task === undefined ? [] : [c.task]))))
    if (!open || named.size === 0) return
    let here = true
    store.read(DATA_FILE).then((text) => {
      if (!here || text === null) return
      const mine = parseJson(text).tasks.filter((t) => t.deleted !== true && named.has(t.title))
      setLinks(new Map(mine.map((t) => [t.title, routeHash({ app: 'builder', params: { task: t.id } })])))
    }).catch(() => undefined) // not signed in, or a file that cannot be read: the change log shows without links
    return () => { here = false }
  }, [store, releases, open])
  return links
}
