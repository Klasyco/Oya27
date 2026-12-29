import { useEffect, useState } from 'react'
import { secondsLeft } from '../lib/countdown'
import Fireworks from './Fireworks'
import Skeleton from './Skeleton'

export default function Countdown() {
  const [seconds, setSeconds] = useState<number | null>(null)
  useEffect(() => {
    let offset = 0
    let synced = false
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 5000)
    function tick() {
      const next = secondsLeft(Date.now() + offset)
      if (next > 0 || synced) setSeconds(next)
    }
    const start = Date.now()
    void fetch('/api/countdown', { signal: controller.signal, cache: 'no-store' }).then(res => res.json()).then(({ serverTime }) => {
      const remote = Date.parse(serverTime)
      if (Number.isFinite(remote)) offset = remote - (Date.now() + start) / 2
    }).catch(() => {}).finally(() => {
      window.clearTimeout(timeout)
      synced = true
      tick()
    })
    tick()
    const timer = window.setInterval(tick, 250)
    return () => { controller.abort(); window.clearTimeout(timeout); window.clearInterval(timer) }
  }, [])
  const remaining = seconds ?? 0
  const finished = seconds !== null && seconds <= 0
  const units = [
    ['Days', Math.floor(remaining / 86400)],
    ['Hours', Math.floor(remaining / 3600) % 24],
    ['Minutes', Math.floor(remaining / 60) % 60],
    ['Seconds', remaining % 60],
  ] as const
  return <>
    <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5" role="timer" aria-label="Time until 2027">
      {units.map(([label, value]) => <div key={label} className="flex min-w-0 flex-col items-center rounded-[12px] border border-white/10 bg-white/5 backdrop-blur-sm px-0.5 py-2.5 sm:py-3">
        {seconds === null ? <Skeleton className="h-[clamp(1.55rem,5.4vw,2.9rem)] w-2/3" />
          : <span className="font-poster text-[clamp(1.55rem,5.4vw,2.9rem)] leading-none gold-fill bg-clip-text text-transparent tabular-nums">{String(value).padStart(2, '0')}</span>}
        <span className="mt-1.5 text-[12px] font-semibold text-[#ded0e8] sm:tracking-[0.12em] sm:uppercase">{label}</span>
      </div>)}
    </div>
    <p role="status" className="sr-only">{seconds === null ? 'Loading countdown' : finished ? 'Happy New Year!' : ''}</p>
    <Fireworks active={finished} />
  </>
}
