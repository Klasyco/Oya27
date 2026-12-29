import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import 'leaflet/dist/leaflet.css'
import '../src/index.css'
import Analytics from '../components/Analytics'

export const metadata: Metadata = {
  metadataBase: new URL('https://oya27.vercel.app'),
  title: 'Oya27 · New Year Countdown',
  description: 'Count down to 2027, create a New Year wish, and share your year in review.',
  icons: { icon: { url: '/favicon.ico?v=2', type: 'image/x-icon' } },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: `
        (() => {
          let saved
          try { saved = localStorage.getItem('oya27-theme') } catch {}
          document.documentElement.dataset.theme = saved === 'light' || saved === 'dark'
            ? saved : matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
        })()
      ` }} />
    </head>
    <body>{children}<Analytics /></body>
  </html>
}
