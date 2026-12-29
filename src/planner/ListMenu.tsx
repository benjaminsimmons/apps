/** The lists in the menu, under their areas, with New list: the same in Planner and App Builder. */
import type { JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import { live } from '../shared/records.ts'
import { liveLists, openCount, listTasks } from './views.ts'
import { liveAreas } from './focus.ts'
import { listColour } from './listColours.ts'
import { useDragOrder } from './useDragOrder.ts'
import { MenuLink } from './MenuLink.tsx'
import { useAppName } from './appParts.ts'
import type { SidebarProps } from './Sidebar.tsx'
import type { Area, PlannerList } from './types.ts'

export type ListMenuProps = Pick<SidebarProps, 'data' | 'current' | 'onAddList' | 'onPick' | 'onOrderLists' | 'onDropTask'> & {
  /** Only these areas' lists show; those of other areas fold away under Other lists, and a list with no area, such as a new one, stays in sight. Every list shows when left out, or with the planning extras off. */
  areaIds?: string[]
}

export function ListMenu(props: ListMenuProps): JSX.Element {
  const { data, current, areaIds } = props
  const app = useAppName()
  const extras = data.settings.extras
  const lists = liveLists(data)
  const areas = live(data.areas)
  const drag = useDragOrder(lists.map((l) => l.id), (ids) => { props.onOrderLists?.(ids) })
  const inArea = (list: PlannerList) => extras && list.areaId != null && areas.some((a) => a.id === list.areaId)

  const listItem = (list: PlannerList) => {
    const rows = props.onOrderLists === undefined ? undefined : drag.rowProps(list.id)
    return (
      <MenuLink key={list.id} href={routeHash({ app, view: 'list', id: list.id })} icon="list" name={list.name} current={current === 'list:' + list.id}
        count={openCount(listTasks(data, list.id))} onPick={props.onPick} colour={listColour(list)}
        dropTarget={rows !== undefined && drag.over === list.id && drag.dragging !== list.id}
        drag={rows && {
          ...rows,
          onDrop: (e: React.DragEvent) => {
            e.preventDefault()
            const taskId = e.dataTransfer?.getData('application/x-planner-task')
            if (taskId) props.onDropTask?.(taskId, list.id)
            rows.onDrop(e)   // clears the highlight, for a task as for a list
          },
        }} />
    )
  }
  const group = (area: Area) => {
    const members = lists.filter((l) => l.areaId === area.id)
    if (members.length === 0) return null
    return (
      <section key={area.id} className="area-group" aria-labelledby={'group-' + area.id}>
        <h3 id={'group-' + area.id}>{area.name}</h3>
        <ul className="lists">{members.map(listItem)}</ul>
      </section>
    )
  }

  const loose = lists.filter((l) => !inArea(l))
  const open = extras ? liveAreas(data).filter((a) => a.archived !== true) : []
  const archived = extras ? areas.filter((a) => a.archived === true && lists.some((l) => l.areaId === a.id)) : []
  const chosen = extras && areaIds !== undefined ? open.filter((a) => areaIds.includes(a.id)) : null
  const rest = chosen === null ? [] : open.filter((a) => !chosen.includes(a))
  const hidesCurrent = lists.filter((l) => rest.some((a) => a.id === l.areaId)).some((l) => current === 'list:' + l.id)
  return (
    <>
      <h2>Lists</h2>
      {chosen === null ? <>
        <ul className="lists">{loose.map(listItem)}</ul>
        {open.map(group)}
      </> : <>
        {loose.length > 0 && <ul className="lists">{loose.map(listItem)}</ul>}
        {chosen.map(group)}
        {rest.some((a) => lists.some((l) => l.areaId === a.id)) && (
          <details className="archive" open={hidesCurrent}>
            <summary>Other lists</summary>
            {rest.map(group)}
          </details>
        )}
      </>}
      {archived.length > 0 && (
        <details className="archive">
          <summary>Archive</summary>
          {archived.map(group)}
        </details>
      )}

      <form className="new-list" onSubmit={(e) => {
        e.preventDefault()
        const input = e.currentTarget.querySelector('input') as HTMLInputElement
        if (props.onAddList(input.value)) input.value = ''
      }}>
        <label htmlFor="new-list">New list</label>
        <input id="new-list" type="text" autoComplete="off" />
        <button type="submit">Add list</button>
      </form>
    </>
  )
}
