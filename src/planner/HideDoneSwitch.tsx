/** The "Hide completed tasks" switch, and the hook that keeps each place's choice in this browser
 * ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"). */
import { useState, type JSX } from 'react'
import { HIDE_DONE_ITEM, readHideDone, setHideDone } from './hideDone.ts'

const read = (): string[] => {
  try { return readHideDone(localStorage.getItem(HIDE_DONE_ITEM)) } catch { return [] }
}

/** Whether `place` hides its completed tasks on this device, and a way to change it. */
export function useHideDone(place: string): [boolean, (hide: boolean) => void] {
  const [places, setPlaces] = useState<string[]>(read)
  const set = (hide: boolean) => {
    const next = setHideDone(read(), place, hide)
    try { localStorage.setItem(HIDE_DONE_ITEM, JSON.stringify(next)) } catch { /* kept until reload */ }
    setPlaces(next)
  }
  return [places.includes(place), set]
}

export interface HideDoneSwitchProps {
  /** True while completed tasks are hidden. */
  hide: boolean
  onHide: (hide: boolean) => void
}

export function HideDoneSwitch({ hide, onHide }: HideDoneSwitchProps): JSX.Element {
  return (
    <div className="check hide-done">
      <input id="hide-done" type="checkbox" role="switch" checked={hide} onChange={(e) => onHide(e.target.checked)} />
      <label htmlFor="hide-done">Hide completed tasks</label>
    </div>
  )
}
