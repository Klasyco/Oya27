import type { Metadata } from 'next'

const homepageImage = {
  url: '/api/og/home',
  width: 1200,
  height: 630,
  alt: 'Oya27 New Year Countdown 2027',
}

export function socialMetadata(url: string, title: string, description: string, image = homepageImage): Metadata {
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      siteName: 'Oya27',
      type: 'website',
      images: [{
        ...image,
        type: 'image/png',
      }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image.url],
    },
  }
}
