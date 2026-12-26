import { useEffect } from 'react'

export function celebrate() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  void import('canvas-confetti').then(({ default: confetti }) => confetti({
    particleCount: 85, spread: 85, origin: { y: 0.64 }, colors: ['#f5cb73', '#c9a6ff', '#fff2b9', '#de7cf1'], zIndex: 1000, disableForReducedMotion: true,
  })).catch(() => {})
}

export default function Fireworks({ active }: { active: boolean }) {
  useEffect(() => {
    if (!active || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    celebrate()
    const loop = window.setInterval(celebrate, 1100)
    const end = window.setTimeout(() => window.clearInterval(loop), 14500)
    return () => { window.clearInterval(loop); window.clearTimeout(end) }
  }, [active])
  return null
}
