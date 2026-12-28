import App from '../../src/App'
import { socialMetadata } from '../social-metadata'

export const metadata = socialMetadata(
  '/dev',
  'Developers · Oya27 Countdown Widget',
  'Preview the 2027 countdown, copy the embed code for your site and explore the Oya27 API.',
)

export default function Page() { return <App route="/dev" /> }
