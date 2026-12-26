import App from '../../src/App'
import { socialMetadata } from '../social-metadata'

export const metadata = socialMetadata(
  '/wish',
  'Wish · Oya27',
  'Make a New Year card for someone who made your year. Send them a wish for 2027.',
)

export default function Page() { return <App route="/wish" /> }
