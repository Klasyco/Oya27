import App from '../../src/App'
import { parseCard } from '../../lib/cards'
import { socialMetadata } from '../social-metadata'

const defaultImage = '/api/og/wrapped?title=My%202026%20Wrapped&word=Growth&win=Biggest%20win&survived=All%20of%20the%20above&song=My%20song&energy=Money'

type SearchParams = Record<string, string | string[] | undefined>

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(await searchParams)) {
    if (value !== undefined) params.set(key, Array.isArray(value) ? value[0] : value)
  }
  const card = parseCard('wrapped', params)
  let page = '/wrapped'
  let image = defaultImage
  if (card) {
    const id = params.get('id')
    const query = new URLSearchParams()
    const decoded = id && parseCard('wrapped', new URLSearchParams({ id }))
    if (id && decoded) {
      query.set('id', id)
      // Standard titles are derived from the answers. Older custom titles need an override.
      if (decoded.title !== card.title) query.set('title', card.title)
    } else {
      query.set('title', card.title)
      query.set('text', card.text)
    }
    page += '?' + query
    image = '/api/og/wrapped?' + query
  }
  return socialMetadata(
    page,
    '2026 Wrapped · Oya27',
    'Answer seven quick questions about your 2026. The last two are optional. Share your year in one story.',
    { url: image, width: 1080, height: 1920, alt: card?.title ?? 'My 2026 Wrapped' },
  )
}

export default function Page() { return <App route="/wrapped" /> }
