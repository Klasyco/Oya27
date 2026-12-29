export const pages = new Set(['/', '/wish', '/wrapped', '/map', '/wall', '/dev', '/celebration'])
export const actions = {
  wish_generated: '/wish',
  wrapped_completed: '/wrapped',
  wall_posted: '/wall',
  map_spot_submitted: '/map',
  rsvp_clicked: '/map',
} as const
export const sources = ['cache', 'gemini', 'fallback'] as const
type Source = typeof sources[number]

export function track(type: 'page_view', route: string): void
export function track(type: 'wish_generated', source: Source): void
export function track(type: Exclude<keyof typeof actions, 'wish_generated'>): void
export function track(type: 'page_view' | keyof typeof actions, value?: string) {
  const route = type === 'page_view' ? value : actions[type]
  if (!route || !pages.has(route)) return
  const source = type === 'wish_generated' ? value : undefined
  void fetch('/api/event', {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, route, source, website: '' }),
  }).catch(() => {})
}
