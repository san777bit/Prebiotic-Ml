import { createContext, useContext, useEffect, useState } from 'react'
import { texts } from './texts.js'

const I18nContext = createContext(null)
export const useI18n = () => useContext(I18nContext)

const initial = () =>
  localStorage.getItem('formose-lang') ?? (navigator.language.startsWith('ru') ? 'ru' : 'en')

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(initial)

  useEffect(() => {
    localStorage.setItem('formose-lang', lang)
    document.documentElement.lang = lang
  }, [lang])

  /** t('key', { n: 5 }) finds the text and replaces {n}. Unknown keys (server messages) are shown as is. */
  function t(key, values = {}) {
    const pair = texts[key]
    const text = pair ? pair[lang === 'ru' ? 1 : 0] : key
    return text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '')
  }
  const number = (value, digits = 2) =>
    value == null ? '–' : value.toLocaleString(lang, { maximumFractionDigits: digits })

  return <I18nContext value={{ lang, setLang, t, number }}>{children}</I18nContext>
}
