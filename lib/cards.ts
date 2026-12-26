import { sanitizeText } from './sanitize'

export const palettes = {
  gold: { ink: '#211225', paper: '#130c19', accent: '#ffda88', label: 'Gold' },
  purple: { ink: '#362058', paper: '#160d2c', accent: '#d8b6ff', label: 'Purple' },
  green: { ink: '#143b33', paper: '#081e1b', accent: '#a9edb9', label: 'Green' },
}

export type Card = { kind: 'wish' | 'wrapped'; from: string; title: string; text: string; theme: keyof typeof palettes }
export const cardHeight = (kind: Card['kind']) => kind === 'wish' ? 1350 : 1920
export const cardLabel = (kind: Card['kind']) => kind === 'wish' ? 'A NEW YEAR WISH' : 'MY 2026 WRAPPED'

export function parseCard(kind: Card['kind'], query: URLSearchParams): Card | null {
  const title = sanitizeText(query.get('to') ?? query.get('title') ?? '', 64)
  const text = sanitizeText(query.get('text') ?? '', 360)
  if (!title || !text) return null
  const theme = query.get('template')
  return { kind, title, text, from: sanitizeText(query.get('from') ?? '', 36), theme: theme === 'purple' || theme === 'green' ? theme : 'gold' }
}

export function cardQuery(card: Card) {
  return new URLSearchParams({ [card.kind === 'wish' ? 'to' : 'title']: card.title, from: card.from, text: card.text, template: card.theme })
}
