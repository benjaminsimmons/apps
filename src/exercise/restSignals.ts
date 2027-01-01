let audio: AudioContext | null = null

function sound(context: AudioContext, volume: number, at: number): void {
  const beep = context.createOscillator()
  const gain = context.createGain()
  gain.gain.value = volume
  beep.frequency.value = 880
  beep.connect(gain).connect(context.destination)
  beep.start(context.currentTime + at)
  beep.stop(context.currentTime + at + 0.15)
}

/** Gets the sound ready. Call it from a tap: phones allow a later sound only when the tap itself started one, so this plays a silent one. */
export function readySound(): void {
  try {
    audio ??= new AudioContext()
    void audio.resume().catch(() => undefined)
    sound(audio, 0, 0)
  } catch {
    audio = null
  }
}

/** Three short beeps, and a buzz on phones that can. */
export function playRestOver(): void {
  navigator.vibrate?.(400)
  const context = audio
  if (context === null) return
  void context.resume().then(() => { for (const at of [0, 0.3, 0.6]) sound(context, 0.3, at) }).catch(() => undefined)
}

/** Keeps the screen on, where the browser can, until the function it gives back is called. */
export function keepScreenOn(): () => void {
  let done = false
  let lock: WakeLockSentinel | null = null
  const drop = () => { void lock?.release().catch(() => undefined) }
  // The browser lets the screen go when the page is hidden, so it is asked again when the page is back.
  const ask = () => {
    if (document.visibilityState !== 'visible') return
    void navigator.wakeLock?.request('screen').then((got) => { lock = got; if (done) drop() }).catch(() => undefined)
  }
  ask()
  document.addEventListener('visibilitychange', ask)
  return () => { done = true; document.removeEventListener('visibilitychange', ask); drop() }
}
