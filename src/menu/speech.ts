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
      r.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          onError(MIC_BLOCKED)
        } else if (event.error === 'no-speech') {
          onError(NOTHING_HEARD)
        } else if (event.error !== 'aborted') {
          onError(LISTEN_FAILED)
        }
      }
      r.onend = () => onEnd()
      r.start()
    },
    stop() {
      if (current !== null) current.stop()
    },
  }
}
