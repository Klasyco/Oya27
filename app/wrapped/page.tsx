import App from '../../src/App'
import { socialMetadata } from '../social-metadata'

export const metadata = socialMetadata(
  '/wrapped',
  '2026 Wrapped · Oya27',
  'Answer five questions about your 2026 and share your year in one story.',
)

export default function Page() { return <App route="/wrapped" /> }
