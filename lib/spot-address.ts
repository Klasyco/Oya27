export const addressLabels = {
  street: 'Street name', city: 'City', state: 'State', country: 'Country',
  postal_code: 'Postal / ZIP code', bus_stop: 'Closest bus stop',
}
export type Address = Record<keyof typeof addressLabels, string>
export const addressKeys = Object.keys(addressLabels) as (keyof Address)[]

export function parseAddress(value: unknown): Address | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const fields = value as Record<string, unknown>
  const address = {} as Address
  for (const key of addressKeys) {
    const raw = fields[key] ?? ''
    if (typeof raw !== 'string' || raw.length > 160) return null
    address[key] = raw.trim()
    if (!address[key] && key !== 'bus_stop' && key !== 'postal_code') return null
  }
  return address
}

export function formatAddress({ street, city, state, country, postal_code }: Address) {
  const region = city.trim().toLowerCase() === state.trim().toLowerCase() ? '' : state
  return [street, city, region, postal_code, country].map(part => part.trim()).filter(Boolean).join(', ')
}
