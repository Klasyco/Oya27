import App from '../src/App'
import { socialMetadata } from './social-metadata'
import { versionImage } from '../lib/deployment'

const image = {
  url: 'https://oya27.vercel.app/og-home.png',
  width: 1200,
  height: 630,
  type: 'image/png',
  alt: 'Oya27 New Year 2027',
}

const homepage = 'https://oya27.vercel.app/'
const social = socialMetadata(
  homepage,
  'Oya27 · New Year Countdown',
  'Count down to 2027 with Oya27. Send a New Year wish, share your 2026 Wrapped and find events near you on the Crossover Map.',
  image,
)

export const metadata = {
  ...social,
  authors: [{ name: 'Oya27' }],
  // Next strips the root slash from openGraph.url. Emit it once via React's head metadata.
  openGraph: { ...social.openGraph, url: undefined },
  twitter: { ...social.twitter, images: [{ ...image, url: versionImage(image.url) }] },
}

export default function Page() {
  return <>
    <meta property="og:url" content={homepage} />
    <App route="/" />
  </>
}
