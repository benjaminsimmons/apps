/** Gets a short sound ready and gives back what plays it. Call it from a tap: phones refuse sound that no tap asked for. */
export function restSound(): () => void {
  if (typeof AudioContext === 'undefined') return () => undefined
  const audio = new AudioContext()
  return () => {
    navigator.vibrate?.(400)
    for (const at of [0, 0.3, 0.6]) {
      const beep = audio.createOscillator()
      const volume = audio.createGain()
      volume.gain.value = 0.3
      beep.frequency.value = 880
      beep.connect(volume).connect(audio.destination)
      beep.start(audio.currentTime + at)
      beep.stop(audio.currentTime + at + 0.15)
      if (at === 0.6) beep.onended = () => { void audio.close() }
    }
  }
}

/** Keeps the screen on, where the browser can, until the function it gives back is called. */
export function keepScreenOn(): () => void {
  let done = false
  let lock: WakeLockSentinel | null = null
  const drop = () => { void lock?.release().catch(() => undefined) }
  void navigator.wakeLock?.request('screen').then((got) => { lock = got; if (done) drop() }).catch(() => undefined)
  return () => { done = true; drop() }
}
