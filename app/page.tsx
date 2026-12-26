import App from '../src/App'
import { socialMetadata } from './social-metadata'

export const metadata = socialMetadata(
  '/',
  'Oya27 · New Year Countdown',
  'Count down to 2027, create a New Year wish, and share your year in review.',
)

export default function Page() { return <App route="/" /> }
