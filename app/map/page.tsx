import App from '../../src/App'
import { socialMetadata } from '../social-metadata'

export const metadata = socialMetadata(
  '/map',
  'Crossover Map · Oya27',
  'Find New Year’s Eve events near you, see who’s going and get directions.',
)

export default function Page() { return <App route="/map" /> }
