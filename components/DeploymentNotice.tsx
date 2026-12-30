'use client'

import { useEffect, useState } from 'react'
import { deployVersion } from '../lib/deployment'

const key = 'oya27_deploy_version'
const prompted = 'oya27_prompted_version'

export default function DeploymentNotice() {
  const [target, setTarget] = useState('')

  useEffect(() => {
    let active = true
    let checking = false
    let shown = ''

    function offer(version: string) {
      if (shown === version) return
      try {
        if (sessionStorage.getItem(prompted) === version) return
        sessionStorage.setItem(prompted, version)
      } catch { /* Storage may be disabled. */ }
      shown = version
      setTarget(version)
    }

    try {
      const stored = localStorage.getItem(key)
      if (!stored) localStorage.setItem(key, deployVersion)
      else if (stored !== deployVersion) offer(deployVersion)
    } catch { /* Live checks still work without storage. */ }

    // A tab can outlive its bundle, even if another tab already updated localStorage.
    async function check() {
      if (checking || document.hidden) return
      checking = true
      try {
        const response = await fetch('/api/version', {
          cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
          signal: AbortSignal.timeout(5000),
        })
        if (!response.ok) return
        const { version } = await response.json()
        if (active && typeof version === 'string' && version && version !== deployVersion) offer(version)
      } catch { /* Offline tabs can check again when they reconnect. */ }
      finally { checking = false }
    }

    void check()
    const interval = window.setInterval(check, 300_000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)
    window.addEventListener('pageshow', check)
    return () => {
      active = false
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', check)
      window.removeEventListener('pageshow', check)
    }
  }, [])

  function acknowledge() {
    try { localStorage.setItem(key, target) } catch { /* Allow refresh without storage. */ }
    setTarget('')
  }

  if (!target) return null
  return <div role="status" className="fixed inset-x-3 bottom-4 z-[2000] mx-auto flex max-w-md flex-wrap items-center gap-x-3 rounded-xl border border-share-edge bg-ink px-4 py-2 text-sm text-strong shadow-xl">
    <span className="min-w-40 flex-1">A new version of Oya27 is available</span>
    <button type="button" className="min-h-11 font-semibold text-gold underline" onClick={() => {
      acknowledge()
      window.location.reload()
    }}>Refresh</button>
    <button type="button" className="min-h-11 min-w-11 text-muted" onClick={() => setTarget('')}>Later</button>
  </div>
}
