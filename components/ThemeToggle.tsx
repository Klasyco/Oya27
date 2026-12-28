'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import { Moon, Sun } from 'lucide-react'

const key = 'oya27-theme'

function readPreference() {
  try {
    const saved = localStorage.getItem(key)
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* Storage can be unavailable in private browsing. */ }
  return null
}

export default function ThemeToggle() {
  const [light, setLight] = useState(false)
  const [manual, setManual] = useState<boolean>()

  useEffect(() => {
    // The layout script already applied the initial preference before paint.
    setLight(document.documentElement.dataset.theme === 'light')
    setManual(readPreference() !== null)
    function onStorage(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return
      const saved = readPreference()
      setManual(saved !== null)
      if (saved) {
        document.documentElement.dataset.theme = saved
        setLight(saved === 'light')
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (manual !== false) return
    const system = matchMedia('(prefers-color-scheme: light)')
    function followSystem() {
      document.documentElement.dataset.theme = system.matches ? 'light' : 'dark'
      setLight(system.matches)
    }
    followSystem()
    system.addEventListener('change', followSystem)
    return () => system.removeEventListener('change', followSystem)
  }, [manual])

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement
    const next = root.dataset.theme === 'light' ? 'dark' : 'light'
    // Save before the asynchronous animation so an immediate reload keeps the choice.
    setManual(true)
    try { localStorage.setItem(key, next) } catch { /* Keep the in-page selection. */ }
    function apply() {
      root.dataset.theme = next
      setLight(next === 'light')
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply()
      return
    }
    function fade() {
      root.classList.add('theme-fade')
      apply()
      window.setTimeout(() => root.classList.remove('theme-fade'), 250)
    }
    if (!document.startViewTransition) return fade()
    const rect = event.currentTarget.getBoundingClientRect()
    root.style.setProperty('--theme-x', (rect.left + rect.width / 2) + 'px')
    root.style.setProperty('--theme-y', (rect.top + rect.height / 2) + 'px')
    root.classList.add('theme-reveal')
    function cleanup() {
      root.classList.remove('theme-reveal')
      root.style.removeProperty('--theme-x')
      root.style.removeProperty('--theme-y')
    }
    try {
      const transition = document.startViewTransition(apply)
      // Interrupting a reveal skips the animation but still applies its update.
      void transition.ready.catch(() => {})
      void transition.finished.then(cleanup, cleanup)
    } catch {
      cleanup()
      fade()
    }
  }

  return <button type="button" aria-pressed={light} aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}
    className="theme-toggle grid h-11 w-14 shrink-0 cursor-pointer place-items-center rounded-full" onClick={toggle}>
    <span className="theme-track" aria-hidden="true">
      <span className="theme-thumb"><Sun size={16} /><Moon size={15} /></span>
    </span>
  </button>
}
