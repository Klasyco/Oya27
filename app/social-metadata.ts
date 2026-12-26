import type { Metadata } from 'next'

const homepageImage = {
  url: '/api/og/wish?from=Oya27&to=You&text=Count%20down%20to%202027%20together!&template=gold',
  height: 1350,
  alt: 'Oya27 New Year 2027',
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
        width: 1080,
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
