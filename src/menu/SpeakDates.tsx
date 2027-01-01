import { useState, type JSX } from 'react'
import { parseSpokenDates, type SpokenDate } from './phrase.ts'
import { LISTEN_FAILED, type Listener } from '../shared/speech.ts'
import type { DateString } from './types.ts'

export interface SpeakDatesProps {
  /** Null when the browser cannot listen. */
  listener: Listener | null
  /** Asks Gemini to read the words. Null when there is no Gemini key. Rejects with a message to show. */
  readWithAi: ((text: string) => Promise<SpokenDate[]>) | null
  today: DateString
  /** Called with the items and dates found, each time words are read and something is found. */
  onRead: (found: SpokenDate[]) => void
}

export const CANNOT_LISTEN = 'This browser cannot listen, so type the foods and their dates in the box instead.'
export const SAY_FIRST = 'Say or type the foods and their dates first.'
export const NONE_FOUND = 'No dates found. Say each food, then its date, such as chicken 2nd Jan.'
export const ADD_KEY = 'To read harder sentences, add your own Gemini key in Settings.'

export function SpeakDates(props: SpeakDatesProps): JSX.Element {
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const [problem, setProblem] = useState('')
  const [leftOver, setLeftOver] = useState('')
  const [needsAi, setNeedsAi] = useState(false)
  const [asking, setAsking] = useState(false)

  const read = (words: string) => {
    setLeftOver('')
    setNeedsAi(false)
    if (words.trim() === '') { setProblem(SAY_FIRST); return }
    const r = parseSpokenDates(words, props.today)
    setLeftOver(r.leftOver)
    setNeedsAi(r.leftOver !== '' || r.found.length === 0)
    if (r.found.length > 0) { setProblem(''); props.onRead(r.found) } else setProblem(NONE_FOUND)
  }
  const change = (value: string) => { setText(value); setProblem(''); setLeftOver(''); setNeedsAi(false) }
  const listen = () => {
    const listener = props.listener
    if (listener === null) return
    if (listening) { listener.stop(); return }
    setProblem('')
    setListening(true)
    try {
      listener.start((heard) => { setText(heard); read(heard) }, setProblem, () => setListening(false))
    } catch {
      setListening(false)
      setProblem(LISTEN_FAILED)
    }
  }
  const ask = async () => {
    if (props.readWithAi === null) return
    setAsking(true)
    try {
      const found = await props.readWithAi(text)
      setLeftOver('')
      setNeedsAi(false)
      setProblem('')
      props.onRead(found)
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e))
    } finally {
      setAsking(false)
    }
  }
  return (
    <div className="speak">
      {props.listener !== null
        ? <button type="button" onClick={listen}>{listening ? 'Stop listening' : 'Speak the dates'}</button>
        : <p>{CANNOT_LISTEN}</p>}
      <div className="field">
        <label htmlFor="spoken">Foods and their dates</label>
        <textarea id="spoken" rows={3} value={text} onChange={(e) => change(e.target.value)} />
      </div>
      <p className="hint">For example: mince meat 1st Jan, chicken 2nd Jan</p>
      <button type="button" className="secondary" onClick={() => read(text)}>Read the dates</button>
      {leftOver !== '' && <p className="left-over">{'No date heard for: ' + leftOver}</p>}
      {needsAi && (props.readWithAi !== null
        ? <button type="button" className="secondary" disabled={asking} onClick={() => { void ask() }}>{asking ? 'Asking Gemini…' : 'Ask Gemini to read it'}</button>
        : <p>{ADD_KEY}</p>)}
      {problem !== '' && <p role="alert" className="message">{problem}</p>}
    </div>
  )
}
