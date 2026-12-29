'use client'

import { useEffect, useRef, useState } from 'react'
import { Play, X } from 'lucide-react'
import Skeleton from './Skeleton'

const glass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gold/40 bg-video/80 px-4 text-sm font-bold text-gold backdrop-blur-md hover:border-gold'

export default function CelebrationVideo({ autoOpen = false }: { autoOpen?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [source, setSource] = useState<{ src: string; poster: string } | null>(null)
  const [reduced, setReduced] = useState(false)
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(false)

  function open() {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    setFailed(false)
    setLoading(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    setSource(window.matchMedia('(orientation: portrait)').matches
      ? {
          src: '/videos/celebration-vertical-720.mp4',
          poster: '/videos/celebration-vertical-poster.jpg',
        }
      : {
          src: '/videos/celebration-landscape-720.mp4',
          poster: '/videos/celebration-poster.jpg',
        })
    dialog.current?.showModal()
  }

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    function changed() {
      setReduced(motion.matches)
      if (motion.matches) video.current?.pause()
    }
    motion.addEventListener('change', changed)
    if (autoOpen && !dialog.current?.open) open()
    return () => motion.removeEventListener('change', changed)
  }, [autoOpen])

  function close() {
    video.current?.pause()
    dialog.current?.close()
    setSource(null)
  }

  return <div className="mt-4">
    <button type="button" className={glass} onClick={open} aria-haspopup="dialog">
      <Play size={16} aria-hidden="true" /> Watch full celebration
    </button>
    <dialog ref={dialog} aria-label="New Year celebration" onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === event.currentTarget) close() }}
      className="night fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-[#070510]/95 p-0 text-strong backdrop:bg-black/90 open:grid open:place-items-center">
      <button type="button" className={`${glass} absolute top-4 right-4 z-10`} onClick={close}>
        <X size={17} aria-hidden="true" /> Close
      </button>
      {source && (failed
        ? <p role="alert" className="px-4 text-center text-gold">Cinematic video unavailable</p>
        : <div className="relative" style={{ aspectRatio: source.src.includes('vertical') ? '9/16' : '16/9', width: source.src.includes('vertical') ? 'min(96vw,49.5dvh)' : 'min(96vw,156.44dvh)' }}>
          {loading && <div role="status" className="pointer-events-none absolute inset-0">
            <span className="sr-only">Loading celebration video</span>
            <Skeleton className="h-full" />
          </div>}
          <video key={source.src} ref={video} src={source.src} poster={source.poster}
            onWaiting={() => setLoading(true)} onCanPlay={() => setLoading(false)}
            onPlaying={() => setLoading(false)} onPause={() => setLoading(false)}
            aria-label="New Year fireworks" controls autoPlay={!reduced} muted loop={!reduced} playsInline preload="none" onError={({ currentTarget }) => {
              console.error('[celebration] Video failed to load', {
                src: currentTarget.currentSrc || currentTarget.src,
                code: currentTarget.error?.code,
                message: currentTarget.error?.message,
              })
              setFailed(true)
            }}
            className="relative block size-full object-contain" />
          <p className="pointer-events-none absolute inset-0 grid place-content-center text-center font-poster text-[min(8vw,10vh)] leading-none text-gold [text-shadow:0_2px_10px_#070510,0_0_30px_#f5c54288]">
            HAPPY NEW YEAR 2027
          </p>
        </div>)}
    </dialog>
  </div>
}
