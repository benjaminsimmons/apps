import { describe, expect, it, vi } from 'vitest'
import {
  LISTEN_FAILED, MIC_BLOCKED, NOTHING_HEARD, SPEECH_OFF, STOP_WAIT, browserListener, findRecognition, type RecognitionLike,
} from '../src/shared/speech.ts'

class FakeRecognition implements RecognitionLike {
  static made: FakeRecognition[] = []
  lang = ''
  continuous = true
  interimResults = true
  onresult: RecognitionLike['onresult'] = null
  onerror: RecognitionLike['onerror'] = null
  onend: RecognitionLike['onend'] = null
  started = 0
  stopped = 0
  constructor() { FakeRecognition.made.push(this) }
  start(): void { this.started += 1 }
  stop(): void { this.stopped += 1 }
}
class OtherRecognition extends FakeRecognition {}

function listen(lang?: string): { r: FakeRecognition; texts: string[]; errors: string[]; ends: number[] } {
  FakeRecognition.made = []
  const listener = browserListener({ webkitSpeechRecognition: FakeRecognition }, lang)
  if (listener === null) throw new Error('expected a listener')
  const texts: string[] = []
  const errors: string[] = []
  const ends: number[] = []
  listener.start((t: string) => texts.push(t), (m: string) => errors.push(m), () => ends.push(1))
  return { r: FakeRecognition.made[0], texts, errors, ends }
}
const results = (...said: string[]): { results: ArrayLike<ArrayLike<{ transcript: string }>> } => ({ results: said.map((t) => [{ transcript: t }]) })

describe('shared speech', () => {
  it('find', () => {
    expect(findRecognition({ SpeechRecognition: OtherRecognition, webkitSpeechRecognition: FakeRecognition })).toBe(OtherRecognition)
    expect(findRecognition({ webkitSpeechRecognition: FakeRecognition })).toBe(FakeRecognition)
    expect(findRecognition({})).toBeNull()
  })
  it('none', () => {
    expect(browserListener({})).toBeNull()
  })
  it('settings', () => {
    const { r } = listen()
    expect(r.lang).toBe('en-AU')
    expect(r.continuous).toBe(false)
    expect(r.interimResults).toBe(false)
    expect(r.started).toBe(1)
    expect(r.onresult).not.toBeNull()
    expect(listen('en-GB').r.lang).toBe('en-GB')
  })
  it('result', () => {
    const { r, texts } = listen()
    r.onresult?.(results('mince meat 1st Jan', ' chicken 2nd Jan '))
    expect(texts).toEqual(['mince meat 1st Jan  chicken 2nd Jan'])
    r.onresult?.(results('  '))
    expect(texts).toHaveLength(1)
  })
  it('error', () => {
    const { r, errors } = listen()
    r.onerror?.({ error: 'not-allowed' })
    r.onerror?.({ error: 'service-not-allowed' })
    r.onerror?.({ error: 'no-speech' })
    r.onerror?.({ error: 'aborted' })
    r.onerror?.({ error: 'network' })
    expect(errors).toEqual([MIC_BLOCKED, SPEECH_OFF, NOTHING_HEARD, LISTEN_FAILED])
  })
  it('end', () => {
    const { r, ends } = listen()
    r.onend?.()
    expect(ends).toEqual([1])
  })
  it('error-ends: a problem ends the listening once, even when the browser never says it ended', () => {
    for (const error of ['not-allowed', 'service-not-allowed', 'no-speech', 'aborted', 'network']) {
      const { r, ends } = listen()
      r.onerror?.({ error })
      expect(ends, error).toEqual([1])
      r.onend?.()
      expect(ends, error + ', then the end').toEqual([1])
    }
  })
  it('stop-ends: Stop ends the listening when the browser stays silent, and only the listening it stopped', () => {
    vi.useFakeTimers()
    try {
      FakeRecognition.made = []
      const listener = browserListener({ SpeechRecognition: FakeRecognition })!
      const ends: string[] = []
      listener.start(() => undefined, () => undefined, () => ends.push('first'))
      listener.stop()
      expect(ends).toEqual([])
      listener.start(() => undefined, () => undefined, () => ends.push('second'))
      vi.advanceTimersByTime(STOP_WAIT)
      expect(ends).toEqual(['first'])
    } finally {
      vi.useRealTimers()
    }
  })
  it('stop', () => {
    FakeRecognition.made = []
    const listener = browserListener({ SpeechRecognition: FakeRecognition })
    listener?.stop()
    expect(FakeRecognition.made).toHaveLength(0)
    listener?.start(() => undefined, () => undefined, () => undefined)
    listener?.stop()
    expect(FakeRecognition.made[0].stopped).toBe(1)
  })
})
