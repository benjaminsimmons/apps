import { useId, type JSX } from 'react'
import { REST_LENGTHS, type Rest } from './useRest.ts'

const words = (s: number): string => (s < 60 ? s + ' seconds' : s % 60 === 0 ? s / 60 + (s === 60 ? ' minute' : ' minutes') : Math.floor(s / 60) + ' min ' + (s % 60) + ' s')
const clock = (s: number): string => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')

/** Chooses how long to rest, and starts it. */
export function RestStart({ rest }: { rest: Rest }): JSX.Element {
  const id = useId()
  return (
    <div className="rest-start">
      <div className="field">
        <label htmlFor={id}>Rest between sets</label>
        <select id={id} value={rest.length} onChange={(e) => rest.setLength(Number(e.target.value))}>
          {REST_LENGTHS.map((s) => <option key={s} value={s}>{words(s)}</option>)}
        </select>
      </div>
      <button type="button" className="secondary" onClick={rest.start}>Start rest</button>
    </div>
  )
}

/** The time left, in view on the page until it is stopped or put away. Only its end is read out, not every second. */
export function RestBar({ rest }: { rest: Rest }): JSX.Element {
  const over = rest.left === 0
  return (
    <>
      {rest.left !== null && (
        <div className={over ? 'rest-bar over' : 'rest-bar'}>
          <p role="timer">{over ? 'Rest over' : 'Rest: ' + clock(rest.left)}</p>
          <button type="button" className="secondary" onClick={rest.stop}>{over ? 'Dismiss' : 'Stop'}</button>
        </div>
      )}
      <p role="status" className="sr-only">{over ? 'Rest over. Start your next set.' : ''}</p>
    </>
  )
}
