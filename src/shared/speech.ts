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

export const MIC_BLOCKED = 'The microphone is blocked for this page. Allow it in the browser settings (on an iPhone: Settings, then Apps, then Safari, then Microphone; an older iPhone has Safari in Settings itself), or type instead.'
export const SPEECH_OFF = 'This browser did not allow turning speech into words. On an iPhone, open Settings, then General, then Keyboard, and turn on Enable Dictation; if that does not help, open this page in Safari rather than from the Home Screen. Or type instead.'
export const NOTHING_HEARD = 'Nothing was heard. Try again, or type instead.'
/** How long after Stop to wait for the browser's own end, in milliseconds. */
export const STOP_WAIT = 3000
export const LISTEN_FAILED = 'Listening stopped. Try again, or type instead.'

export function findRecognition(win: object): RecognitionMaker | null {
  const w = win as { SpeechRecognition?: RecognitionMaker; webkitSpeechRecognition?: RecognitionMaker }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function browserListener(win: object, lang = 'en-AU'): Listener | null {
  const Maker = findRecognition(win)
  if (Maker === null) return null
  let current: { r: RecognitionLike; end: () => void } | null = null
  return {
    start(onText, onError, onEnd) {
      const r = new Maker()
      let ended = false
      // Safari on an iPhone can report a problem and never say it has ended, so the first of the two ends the listening.
      const end = () => {
        if (ended) return
        ended = true
        onEnd()
      }
      current = { r, end }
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
        if (event.error === 'not-allowed') {
          onError(MIC_BLOCKED)
        } else if (event.error === 'service-not-allowed') {
          onError(SPEECH_OFF)
        } else if (event.error === 'no-speech') {
          onError(NOTHING_HEARD)
        } else if (event.error !== 'aborted') {
          onError(LISTEN_FAILED)
        }
        end()
      }
      r.onend = end
      r.start()
    },
    stop() {
      if (current === null) return
      current.r.stop()
      setTimeout(current.end, STOP_WAIT)
    },
  }
}
