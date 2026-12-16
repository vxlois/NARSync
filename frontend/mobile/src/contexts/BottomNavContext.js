import { createContext } from 'react'

/**
 * True while the bottom tab bar is visible. Screens rendered above the tab bar
 * skip the bottom safe-area inset because the tab bar already accounts for it.
 */
export const BottomNavContext = createContext(false)
