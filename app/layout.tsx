import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '../src/index.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://oya27.vercel.app'),
  title: 'Oya27 · New Year Countdown',
  description: 'Count down to 2027, create a New Year wish, and share your year in review.',
  icons: { icon: { url: '/favicon.ico?v=2', type: 'image/x-icon' } },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
