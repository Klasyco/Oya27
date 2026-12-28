import App from '../../src/App'
import { socialMetadata } from '../social-metadata'

export const metadata = socialMetadata(
  '/wall',
  'The Wall · Leave It In 2026 · Oya27',
  'What are you leaving behind in 2026? Share it anonymously on The Wall.',
)

export default function Page() { return <App route="/wall" /> }
