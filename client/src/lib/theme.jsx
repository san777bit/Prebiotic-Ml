import { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext(null)
export const useTheme = () => useContext(ThemeContext)

const initial = () =>
  localStorage.getItem('prebiotic-theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

/** The theme is an attribute on <html>; styles.css has the colours of both. */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initial)
  useEffect(() => {
    localStorage.setItem('prebiotic-theme', theme)
    document.documentElement.dataset.theme = theme
  }, [theme])
  return <ThemeContext value={{ theme, toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark') }}>{children}</ThemeContext>
}
