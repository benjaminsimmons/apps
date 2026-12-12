# menu speech.ts

**File:** `src/menu/speech.ts`
**Tests:** `tests/menu-speech.test.ts`
**Depends on:** none

## Purpose
Listening through the phone's microphone with the browser's own speech recognition (the Web Speech API), behind a
small `Listener` interface so the page can be tested with a fake. Many browsers do not have it; then there is no
listener and the user types the same words instead.

## Interface
```ts
/** What the page uses to listen. */
export interface Listener {
  /** Starts listening. Calls `onText` with what was heard, or `onError` with a message to show, then `onEnd` when it stops. */
  start(onText: (text: string) => void, onError: (message: string) => void, onEnd: () => void): void
  stop(): void
}

/** The parts of the browser's `SpeechRecognition` this file uses. */
export interface RecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}
export type RecognitionMaker = new () => RecognitionLike

export const MIC_BLOCKED = 'The microphone is blocked for this page. Allow it in the browser settings, or type the dates instead.'
export const NOTHING_HEARD = 'Nothing was heard. Try again, or type the dates instead.'
export const LISTEN_FAILED = 'Listening stopped. Try again, or type the dates instead.'

export function findRecognition(win: object): RecognitionMaker | null
export function browserListener(win: object, lang?: string): Listener | null
```

## Rules
- **find**: `findRecognition(win)` gives `win.SpeechRecognition` when present, otherwise `win.webkitSpeechRecognition` (Chrome on Android and Safari use this name), otherwise `null`, written exactly as in the Shape.
- **none**: `browserListener(win)` is `null` when `findRecognition(win)` is `null`.
- **settings**: otherwise `start` makes a new recognition with `new Maker()`, sets `lang` to the `lang` argument (default `'en-AU'`), `continuous` to false and `interimResults` to false, sets the three handlers, then calls its `start()`.
- **result**: `onresult` joins the first alternative's `transcript` of every result with a space, trims it, and calls `onText` with it when it is not `''`.
- **error**: `onerror` calls `onError` with `MIC_BLOCKED` for the errors `'not-allowed'` and `'service-not-allowed'`, `NOTHING_HEARD` for `'no-speech'`, nothing for `'aborted'` (the user pressed stop), and `LISTEN_FAILED` for anything else.
- **end**: `onend` calls `onEnd()`.
- **stop**: `stop()` calls `stop()` on the recognition the last `start` made, when there is one; before any `start` it does nothing.

## Shape
```ts
export function findRecognition(win: object): RecognitionMaker | null {
  const w = win as { SpeechRecognition?: RecognitionMaker; webkitSpeechRecognition?: RecognitionMaker }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function browserListener(win: object, lang = 'en-AU'): Listener | null {
  const Maker = findRecognition(win)
  if (Maker === null) return null
  let current: RecognitionLike | null = null
  return {
    start(onText, onError, onEnd) {
      const r = new Maker()
      current = r
      r.lang = lang
      r.continuous = false
      r.interimResults = false
      r.onresult = (event) => {
        const parts: string[] = []
        for (let i = 0; i < event.results.length; i += 1) parts.push(event.results[i][0].transcript)
        const text = parts.join(' ').trim()
        if (text !== '') onText(text)
      }
      // r.onerror as in the error rule, r.onend = () => onEnd()
      r.start()
    },
    stop() {
      if (current !== null) current.stop()
    },
  }
}
```

## Out of scope
Reading the words (`phrase.ts`), keeping the microphone on between phrases, other languages.
