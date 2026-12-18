import { useEffect, useRef, useState } from 'react'
import { Sun, Moon, Check, Globe, ChevronDown, RotateCcw, SunDim, X } from 'lucide-react'
import { usePrefs } from '../context/Preferences'

const languages = { ru: 'Русский', kk: 'Қазақша', en: 'English' }
export default function Settings() {
  const { theme, lang, brightness, set, t } = usePrefs()
  const [panel, open] = useState('')
  const ref = useRef(null)
  const trigger = useRef(null)
  useEffect(() => {
    if (!panel) return
    function outside(e) {
      if (!ref.current?.contains(e.target)) open('')
    }
    function dismiss(e) {
      if (e.key === 'Escape') {
        open('')
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', dismiss)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', dismiss)
    }
  }, [panel])
  function toggle(which, event) {
    trigger.current = event.currentTarget
    open(panel === which ? '' : which)
  }
  function close() {
    open('')
    trigger.current?.focus()
  }
  return (
    <div className="prefs" ref={ref}>
      <button
        type="button"
        className="lang-toggle"
        aria-expanded={panel === 'language'}
        aria-label={t('Язык')}
        title={t('Язык')}
        onClick={(e) => toggle('language', e)}
      >
        <Globe size={18} />
        {lang === 'kk' ? 'KZ' : lang.toUpperCase()}
        <ChevronDown size={14} />
      </button>
      <button
        type="button"
        className="icon appearance-toggle"
        title={t('Тема и яркость')}
        aria-label={t('Тема и яркость')}
        aria-expanded={panel === 'theme'}
        onClick={(e) => toggle('theme', e)}
      >
        {theme === 'dark' ? <Moon /> : <Sun />}
      </button>
      {panel === 'language' && (
        <div role="group" className="pop languages" aria-label={t('Язык')}>
          {Object.entries(languages).map(([code, label]) => (
            <button
              key={code}
              type="button"
              lang={code}
              className="between"
              aria-pressed={lang === code}
              onClick={() => {
                set({ lang: code })
                close()
              }}
            >
              {label}
              {lang === code && <Check size={18} />}
            </button>
          ))}
        </div>
      )}
      {panel === 'theme' && (
        <div className="pop display-prefs" role="group" aria-label={t('Тема и яркость')}>
          <div className="between">
            <b>{t('Тема и яркость')}</b>
            <button type="button" className="icon" aria-label={t('Закрыть')} onClick={close}>
              <X />
            </button>
          </div>
          <div className="modes">
            {[
              ['light', Sun, 'Светлая'],
              ['dark', Moon, 'Тёмная'],
            ].map(([name, Icon, label]) => (
              <button
                type="button"
                key={name}
                aria-pressed={theme === name}
                onClick={() => set({ theme: name })}
              >
                <Icon size={18} />
                {t(label)}
              </button>
            ))}
          </div>
          <div className="between">
            <label htmlFor="brightness">{t('Яркость')}</label>
            <output htmlFor="brightness">{brightness}%</output>
          </div>
          <div className="inline dimmer">
            <SunDim size={20} />
            <input
              type="range"
              id="brightness"
              min="50"
              max="100"
              value={brightness}
              onChange={(e) => set({ brightness: e.target.valueAsNumber })}
            />
            <Sun size={18} />
          </div>
          <button
            type="button"
            className="text-btn"
            onClick={() => set({ theme: 'light', brightness: 100 })}
          >
            <RotateCcw />
            {t('Сбросить настройки')}
          </button>
        </div>
      )}
    </div>
  )
}
