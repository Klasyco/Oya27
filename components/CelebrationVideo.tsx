'use client'

import { useEffect, useRef, useState } from 'react'
import { Play, X } from 'lucide-react'

const glass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gold/40 bg-[#100b19]/80 px-4 text-sm font-bold text-gold backdrop-blur-md hover:border-gold'

export default function CelebrationVideo({ autoOpen = false }: { autoOpen?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [source, setSource] = useState('')
  const [failed, setFailed] = useState(false)

  function open() {
    setFailed(false)
    setSource(window.matchMedia('(orientation: portrait)').matches
      ? '/videos/celebration-vertical' : '/videos/celebration')
    dialog.current?.showModal()
  }

  useEffect(() => {
    if (autoOpen && !dialog.current?.open) open()
  }, [autoOpen])

  function close() {
    video.current?.pause()
    dialog.current?.close()
    setSource('')
  }

  return <div className="mt-4">
    <button type="button" className={glass} onClick={open} aria-haspopup="dialog">
      <Play size={16} aria-hidden="true" /> Watch full celebration
    </button>
    <dialog ref={dialog} aria-label="New Year celebration" onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === event.currentTarget) close() }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-[#070510]/95 p-0 text-white backdrop:bg-black/90 open:grid open:place-items-center">
      <button type="button" className={`${glass} absolute top-4 right-4 z-10`} onClick={close}>
        <X size={17} aria-hidden="true" /> Close
      </button>
      {source && (failed
        ? <p role="alert" className="px-4 text-center text-gold">Cinematic video unavailable</p>
        : <div className="relative">
          <video ref={video} src={source + '.mp4'} poster={source + '-poster.jpg'}
            controls autoPlay muted loop playsInline preload="none" onError={() => setFailed(true)}
            className="block max-h-[88dvh] max-w-[96vw] object-contain" />
          <p className="pointer-events-none absolute inset-0 grid place-content-center text-center font-poster text-[min(8vw,10vh)] leading-none text-gold [text-shadow:0_2px_10px_#070510,0_0_30px_#f5c54288]">
            HAPPY NEW YEAR 2027
          </p>
        </div>)}
    </dialog>
  </div>
}
