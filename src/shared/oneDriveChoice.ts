import { createContext } from 'react'

/** Starts the OneDrive sign-in; null when OneDrive is not set up, which hides its button. */
export const OneDriveChoiceContext = createContext<(() => void) | null>(null)
