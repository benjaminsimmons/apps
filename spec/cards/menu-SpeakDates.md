# menu SpeakDates.tsx

**File:** `src/menu/SpeakDates.tsx`
**Tests:** `tests/menu-SpeakDates.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/phrase.ts`, `src/menu/speech.ts`

## Purpose
The box for best-before dates: press a button and speak (`mince meat 1st Jan, chicken 2nd Jan`), or type the same
words when the browser cannot listen. The words are read by code; with a Gemini key, words the code could not
read can be handed to Gemini. Each time words are read, what was found goes to the page.

## Interface
```ts
import type { JSX } from 'react'
import type { SpokenDate } from './phrase.ts'
import type { Listener } from './speech.ts'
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

export function SpeakDates(props: SpeakDatesProps): JSX.Element
```

## Rules
- **box**: everything is inside `<div className="speak">`, in the order of the rules below, exactly as in the Shape.
- **listen**: first, when `listener` is not null, a `type="button"` button reading `Speak the dates`, or `Stop listening` while listening. `Speak the dates` clears any problem and calls `listener.start(onText, onError, onEnd)`: `onText(text)` puts the text in the box and reads it (rule **read**); `onError(message)` shows the message as the problem; `onEnd()` ends listening. `Stop listening` calls `listener.stop()`. When `listener` is null, a `<p>` reading `CANNOT_LISTEN` instead.
- **typed**: then a `<div className="field">` with a visible `<label htmlFor="spoken">` reading `Foods and their dates` and `<textarea id="spoken" rows={3}>`, then `<p className="hint">` reading `For example: mince meat 1st Jan, chicken 2nd Jan`, then a `type="button"` button with `className="secondary"` reading `Read the dates` that reads the box's text. Changing the box's text clears the problem, the left-over line and the Gemini button.
- **read**: reading text that is only spaces shows `SAY_FIRST` as the problem. Otherwise it runs `parseSpokenDates(text, today)`; when it found anything it calls `onRead(found)`; when it found nothing it shows `NONE_FOUND` as the problem.
- **left-over**: when that left words over, a `<p className="left-over">` reading `No date heard for: ` + the left-over words.
- **gemini**: when the last read left words over or found nothing (and the text was not blank) and `readWithAi` is not null, a `type="button"` button with `className="secondary"` reading `Ask Gemini to read it` (or `Asking Gemini…` and `disabled` while waiting) follows. The button calls `readWithAi(text)`; when it resolves it calls `onRead(found)`, clears the left-over line, the problem and the button; when it rejects it shows the error's message (`e instanceof Error ? e.message : String(e)`) as the problem.
- **gemini-without-key**: in the same case with `readWithAi` null, a `<p>` reading `ADD_KEY` is shown instead of the button.
- **problem**: the problem, when there is one, is one `<p role="alert" className="message">` at the end of the `<div>`.

## Shape
```tsx
import { useState, type JSX } from 'react'
import { parseSpokenDates, type SpokenDate } from './phrase.ts'
import type { Listener } from './speech.ts'
import type { DateString } from './types.ts'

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
    listener.start((heard) => { setText(heard); read(heard) }, (message) => setProblem(message), () => setListening(false))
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
```

## Out of scope
Matching the items to ingredients and saving the dates (the page does that through `onRead`).
