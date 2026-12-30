import type { TextStore } from './storage.ts'
import type { Saving } from './useSavedData.ts'
import { copyName, startSync } from './syncEngine.ts'

const nothing = () => undefined

/**
 * Sends the changes an app has waiting on this device to the chosen place, without opening the app. Does nothing when
 * none are waiting. Changes that cannot be sent stay on this device, still waiting.
 */
export async function sendWaiting<D>(store: TextStore, saving: Saving<D>, clock: () => Date): Promise<void> {
  const { device } = store
  if (device === undefined) return
  const whose = await device.read(saving.file)
  const have = whose?.owner === undefined ? whose : await device.read(copyName(saving.file, whose.owner))
  if (have?.waiting !== true) return
  // A copy that cannot be read is left alone, never written over.
  try { saving.parse(have.text) } catch { return }
  let data = saving.empty(clock())
  const engine = startSync<D>({
    store, device, saving, clock, start: 'empty', online: () => navigator.onLine,
    current: () => data, take: (next) => { data = next },
    onState: nothing, onLoaded: nothing, onRead: nothing, onMessage: nothing,
  })
  await engine.settled()
  engine.stop()
}
