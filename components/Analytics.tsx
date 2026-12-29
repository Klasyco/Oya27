'use client'

import { Analytics as VercelAnalytics, type BeforeSend } from '@vercel/analytics/next'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { pages, track } from '../lib/metrics'

// Card links can contain names and messages, including in encoded IDs.
const cleanPage: BeforeSend = event => {
  const { pathname } = new URL(event.url, window.location.origin)
  if (event.type !== 'pageview' || !pages.has(pathname)) return null
  return { ...event, url: window.location.origin + pathname }
}

export default function Analytics() {
  const path = usePathname()
  const previous = useRef<string | null>(null)
  useEffect(() => {
    if (previous.current === path) return
    previous.current = path
    track('page_view', path)
  }, [path])
  return <VercelAnalytics beforeSend={cleanPage} debug={false} />
}
