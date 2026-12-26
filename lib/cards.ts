import { sanitizeText } from './sanitize'
import { closings, wishes } from './demo'

export const palettes = {
  gold: { ink: '#211225', paper: '#130c19', accent: '#ffda88', label: 'Gold' },
  purple: { ink: '#362058', paper: '#160d2c', accent: '#d8b6ff', label: 'Purple' },
  green: { ink: '#143b33', paper: '#081e1b', accent: '#a9edb9', label: 'Green' },
}

export type Card = { kind: 'wish' | 'wrapped'; from: string; title: string; text: string; theme: keyof typeof palettes }
export const cardHeight = (kind: Card['kind']) => kind === 'wish' ? 1350 : 1920
export const cardLabel = (kind: Card['kind']) => kind === 'wish' ? 'A NEW YEAR WISH' : 'MY 2026 WRAPPED'

const labels = ['My 2026 in a word', 'Biggest win', 'I survived', 'On repeat', '2027 energy']
const titles = new Map([
  ['A setback', 'Still Standing'],
  ['A big change', 'Ready for What’s Next'],
  ['Heartbreak', 'Back on My Feet'],
  ['School', 'Grade-A Survivor'],
  ['Work', 'Out of Office, In My Era'],
  ['All of the above', 'Plot Twist Champion'],
])
export const wrappedTitle = (survived: string) => titles.get(survived) ?? 'Ready for What’s Next'
export const wrappedText = (answers: string[]) => labels.map((label, i) => label + ': ' + answers[i]).join('\n')

const messages = Object.values(wishes).flat()
const endings = Object.values(closings)

// Versioned, self-contained links work on another device without a short-link database.
function pack(card: Card): string[] {
  if (card.kind === 'wish') {
    const message = messages.findIndex(value => card.text.startsWith(value + ' '))
    const ending = endings.findIndex(value => card.text === messages[message] + ' ' + value)
    if (message >= 0 && ending >= 0) return ['w1', card.theme, card.from, String(message), String(ending)]
  } else if (!card.from && card.theme === 'purple') {
    const values = card.text.split('\n').map((line, i) => line.slice(labels[i]?.length + 2))
    if (values.length === labels.length && wrappedText(values) === card.text) return ['r1', ...values]
  }
  // Preserve custom content from older links that does not match a built-in template.
  return ['c1', card.theme, card.from, card.text]
}

export function cardLink(card: Card, origin: string) {
  const url = new URL('/' + card.kind, origin)
  const bytes = new TextEncoder().encode(pack(card).join('\0'))
  const id = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  if (card.kind !== 'wrapped' || unpack(card.kind, id)?.title !== card.title) {
    url.searchParams.set('title', card.title)
  }
  url.searchParams.set('id', id)
  return url.href
}

function unpack(kind: Card['kind'], id: string) {
  if (id.length > 2400 || !/^[\w-]+$/.test(id)) return null
  try {
    const binary = atob(id.replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0))
    const [version, ...data] = new TextDecoder('utf-8', { fatal: true }).decode(bytes).split('\0')
    if (version === 'r1' && kind === 'wrapped' && data.length === labels.length) {
      return { text: wrappedText(data), theme: 'purple', from: '', title: wrappedTitle(data[2]) }
    }
    const [theme, from, value, ending] = data
    if (version === 'c1' && data.length === 3) return { theme, from, text: value, title: kind === 'wrapped' ? 'My 2026 Wrapped' : undefined }
    if (version === 'w1' && kind === 'wish' && data.length === 4 && messages[+value] && endings[+ending]) {
      return { theme, from, text: messages[+value] + ' ' + endings[+ending] }
    }
  } catch {
    // Ignore malformed or truncated links.
  }
  return null
}

export function parseCard(kind: Card['kind'], query: URLSearchParams): Card | null {
  const id = query.get('id')
  const payload = id ? unpack(kind, id) : null
  const title = sanitizeText(query.get('to') ?? query.get('title') ?? payload?.title ?? '', 64)
  const text = sanitizeText(payload?.text ?? query.get('text') ?? '', 360)
  if (!title || !text) return null
  const theme = payload?.theme ?? query.get('template')
  const from = sanitizeText(payload?.from ?? query.get('from') ?? '', 36)
  return { kind, title, text, from, theme: theme === 'purple' || theme === 'green' ? theme : 'gold' }
}

export function cardQuery(card: Card) {
  return new URLSearchParams({ [card.kind === 'wish' ? 'to' : 'title']: card.title, from: card.from, text: card.text, template: card.theme })
}
