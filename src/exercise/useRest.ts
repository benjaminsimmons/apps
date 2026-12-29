import { useEffect, useState } from 'react'
import { EDITION } from '../shared/edition.ts'
import { keepScreenOn, playRestOver, readySound } from './restSignals.ts'

/** The rests to choose from, in seconds. */
export const REST_LENGTHS = [30, 45, 60, 90, 120, 180, 300]
/** Where this browser keeps the length last chosen. */
export const REST_LENGTH_KEY = EDITION.prefix + 'exercise-rest-length'
const USUAL = 60

function savedLength(): number {
  try {
    const saved = Number(localStorage.getItem(REST_LENGTH_KEY))
    return REST_LENGTHS.includes(saved) ? saved : USUAL
  } catch {
    return USUAL
  }
}

export interface Rest {
  length: number
  setLength: (seconds: number) => void
  /** Whole seconds left; 0 when the rest is over; null when there is none. */
  left: number | null
  start: () => void
  /** Ends the rest early, or puts away the note that it is over. */
  stop: () => void
}

/** A rest between sets. It goes by the clock, so it is right again after the phone was locked. */
export function useRest(): Rest {
  const [length, setLengthState] = useState(savedLength)
  const [ends, setEnds] = useState<number | null>(null)
  const [now, setNow] = useState(0)
  const left = ends === null ? null : Math.max(0, Math.ceil((ends - now) / 1000))
  const running = left !== null && left > 0

  useEffect(() => {
    if (!running) return
    const release = keepScreenOn()
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => { window.clearInterval(timer); release() }
  }, [running])
  useEffect(() => { if (left === 0) playRestOver() }, [left])

  return {
    length,
    left,
    setLength: (seconds) => {
      setLengthState(seconds)
      try {
        localStorage.setItem(REST_LENGTH_KEY, String(seconds))
      } catch {
        // The browser will not keep it; the choice still holds until the page is reloaded.
      }
    },
    start: () => {
      readySound()
      const at = Date.now()
      setNow(at)
      setEnds(at + length * 1000)
    },
    stop: () => setEnds(null),
  }
}
