import { useLayoutEffect, useState } from 'react'

const storageKey = 'restro-dashboard-theme'

// Follows the system until the user picks a theme; the choice is stored.
export function useTheme() {
  const [preference, setPreference] = useState(() => window.localStorage.getItem(storageKey) || 'system')
  const [systemTheme, setSystemTheme] = useState(() => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
  const theme = preference === 'system' ? systemTheme : preference

  useLayoutEffect(() => {
    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)')
    const updateSystemTheme = (event) => setSystemTheme(event.matches ? 'dark' : 'light')
    colorScheme.addEventListener('change', updateSystemTheme)
    return () => colorScheme.removeEventListener('change', updateSystemTheme)
  }, [])

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    window.localStorage.setItem(storageKey, next)
    setPreference(next)
  }

  return [theme, toggleTheme]
}
