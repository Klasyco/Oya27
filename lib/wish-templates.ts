export const palettes = {
  gold: { ink: '#211225', paper: '#130c19', accent: '#ffda88', label: 'Gold' },
  purple: { ink: '#362058', paper: '#160d2c', accent: '#d8b6ff', label: 'Purple' },
  'green-naija': { ink: '#143b33', paper: '#081e1b', accent: '#a9edb9', label: 'Green Naija' },
  church: { ink: '#45315a', paper: '#151121', accent: '#ffe1a6', label: 'Church' },
  owambe: { ink: '#713127', paper: '#270d16', accent: '#ffc354', label: 'Owambe' },
  'purple-neon': { ink: '#58228c', paper: '#130924', accent: '#ef9aff', label: 'Purple Neon' },
  sunset: { ink: '#ac452d', paper: '#290e22', accent: '#ffbb87', label: 'Sunset' },
  emerald: { ink: '#046849', paper: '#021c19', accent: '#86f5c2', label: 'Emerald' },
  'midnight-blue': { ink: '#1d417b', paper: '#040c24', accent: '#a3ccff', label: 'Midnight Blue' },
  'rose-gold': { ink: '#86465b', paper: '#260e1d', accent: '#ffc1ad', label: 'Rose Gold' },
  'royal-purple': { ink: '#502579', paper: '#180925', accent: '#e1bdff', label: 'Royal Purple' },
  beach: { ink: '#105465', paper: '#031924', accent: '#96ede7', label: 'Beach' },
  rooftop: { ink: '#363e73', paper: '#0a1023', accent: '#ffce93', label: 'Rooftop' },
  concert: { ink: '#722460', paper: '#160b24', accent: '#fface4', label: 'Concert' },
  vigil: { ink: '#663516', paper: '#190e09', accent: '#ffe2ae', label: 'Vigil' },
  'afro-luxury': { ink: '#63431b', paper: '#171009', accent: '#ffda79', label: 'Afro Luxury' },
}

export type WishTemplate = keyof typeof palettes

export function wishTemplate(value: string | null): WishTemplate {
  const key = value?.trim().toLowerCase().replace(/\s+/g, '-')
  if (key === 'green') return 'green-naija'
  return key && Object.hasOwn(palettes, key) ? key as WishTemplate : 'gold'
}
