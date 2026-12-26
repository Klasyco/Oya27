import type { Metadata } from 'next'
import App from '../src/App'

const previewImage = 'https://oya27.vercel.app/api/og/wish?from=Oya27&to=You&text=Count%20down%20to%202027%20together!&template=gold'

export const metadata: Metadata = {
  openGraph: {
    type: 'website',
    siteName: 'Oya27',
    url: '/',
    images: [{
      url: previewImage,
      type: 'image/png',
      width: 1080,
      height: 1350,
      alt: 'A New Year wish from Oya27 to you. Count down to 2027 together!',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    images: [previewImage],
  },
}

export default function Page() { return <App route="/" /> }
