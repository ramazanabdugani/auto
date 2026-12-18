import { createContext, useContext, useLayoutEffect, useMemo, useState } from 'react'
import { translate } from '../lib/language'

const Preferences = createContext(null)
const key = 'rom.preferences.v1'
const defaults = { lang: 'ru', theme: 'light', brightness: 100 }
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (
      data &&
      ['ru', 'kk', 'en'].includes(data.lang) &&
      ['light', 'dark'].includes(data.theme) &&
      Number.isInteger(data.brightness) &&
      data.brightness >= 50 &&
      data.brightness <= 100
    )
      return { lang: data.lang, theme: data.theme, brightness: data.brightness }
  } catch {
    /* Storage may be blocked in private browsing. */
  }
  return defaults
}
export function PreferencesProvider({ children }) {
  const [prefs, update] = useState(read)
  const { lang, theme, brightness } = prefs
  const value = useMemo(
    () => ({
      ...prefs,
      set: (patch) => update((old) => ({ ...old, ...patch })),
      t: (key) => translate(lang, key),
    }),
    [prefs, lang],
  )
  useLayoutEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dataset.theme = theme
    root.style.setProperty('--luminosity', brightness / 100)
    document.title = 'Rom.cars — ' + translate(lang, 'Автомобили в Казахстане')
    try {
      localStorage.setItem(key, JSON.stringify(prefs))
    } catch {
      /* Tab-only fallback */
    }
  }, [prefs, lang, theme, brightness])
  return <Preferences.Provider value={value}>{children}</Preferences.Provider>
}
export function usePrefs() {
  return useContext(Preferences)
}
