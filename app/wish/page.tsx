import App from '../../src/App'
import { socialMetadata } from '../social-metadata'

export const metadata = socialMetadata(
  '/wish',
  'Wish · Oya27',
  'Make a New Year card for someone who made your year. Send them a wish for 2027.',
  {
    url: '/api/og/wish?from=Oya27&to=You&text=Happy%20New%20Year%202027&template=gold',
    width: 1080,
    height: 1350,
    alt: 'Happy New Year 2027 from Oya27',
  },
)

export default function Page() { return <App route="/wish" /> }
