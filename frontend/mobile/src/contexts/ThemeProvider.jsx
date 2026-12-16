import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Appearance } from 'react-native'
import { ThemeContext, THEME_STORAGE_KEY } from './ThemeContext'
import { darkTokens, lightTokens } from '../theme/tokens'

function systemTheme() {
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light'
}

export default function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(systemTheme)

  useEffect(() => {
    let cancelled = false
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (cancelled) return
        if (stored === 'light' || stored === 'dark') setThemeState(stored)
      })
      .catch(() => {
        // Storage can be unavailable; keep the system theme.
      })
    return () => {
      cancelled = true
    }
  }, [])

  const setTheme = useCallback((next) => {
    const value = next === 'dark' ? 'dark' : 'light'
    setThemeState(value)
    AsyncStorage.setItem(THEME_STORAGE_KEY, value).catch(() => {})
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [setTheme, theme])

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
      tokens: theme === 'dark' ? darkTokens : lightTokens,
    }),
    [theme, setTheme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
