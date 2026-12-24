import { useStoredFlag } from '../shared/storedFlag.ts'

/** Where this browser remembers that the Menu planner's left menu is hidden. A setting of this device only, never merged. */
export const NAV_HIDDEN_KEY = 'menu-nav-hidden'

/** Whether the left menu is hidden on a computer, and a setter that remembers the choice in this browser. */
export function useNavHidden(): [boolean, (hidden: boolean) => void] {
  return useStoredFlag(NAV_HIDDEN_KEY)
}
