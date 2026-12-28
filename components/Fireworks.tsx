import { useEffect, useState } from 'react'
import CelebrationVideo from './CelebrationVideo'

export function celebrate() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  void import('canvas-confetti').then(({ default: confetti }) => confetti({
    particleCount: 85, spread: 85, origin: { y: 0.64 }, colors: ['#f5cb73', '#c9a6ff', '#fff2b9', '#de7cf1'], zIndex: 1000, disableForReducedMotion: true,
  })).catch(() => {})
}

export default function Fireworks({ active }: { active: boolean }) {
  const [effect, setEffect] = useState<HTMLScriptElement | null>()
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    const script = document.createElement('script')
    script.dataset.effectsOnly = ''
    script.src = '/widget.js'
    script.onload = () => setEffect(script)
    script.onerror = () => setEffect(null)
    script.addEventListener('oya27:celebration-end', () => setFinished(true))
    document.body.append(script)
    return () => {
      script.onload = script.onerror = null
      script.remove()
    }
  }, [])

  useEffect(() => {
    if (!active || effect === undefined) return
    if (effect) effect.dispatchEvent(new Event('oya27:celebrate'))
    else {
      celebrate()
      setFinished(true)
    }
  }, [active, effect])
  return active && finished ? <CelebrationVideo /> : null
}
