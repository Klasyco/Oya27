export const spotTypes = {
  church: 'Church',
  club: 'Club',
  fireworks: 'Fireworks',
  party: 'Party',
  concert: 'Concert',
  beach: 'Beach',
  rooftop: 'Rooftop',
  vigil: 'Vigil',
  'house-party': 'House-party',
  other: 'Other',
} as const

export type SpotType = keyof typeof spotTypes
export const spotKeys = Object.keys(spotTypes) as SpotType[]

export const categories = [
  'Confess', 'Forgive', 'Drop', 'Grateful', 'Manifest', 'Lesson', 'Prayer', 'Funny', 'Advice',
] as const
export type Category = typeof categories[number]
export const reportReasons = ['Spam or scam', 'Abuse or threats', 'Personal information', 'Misleading information', 'Other'] as const

export function isCommunityId(id: unknown): id is string {
  return typeof id === 'string' && /^(?:\d{1,18}|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i.test(id)
}

