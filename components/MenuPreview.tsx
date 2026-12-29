import { useEffect, useState } from 'react'
import Skeleton from './Skeleton'

function WallPreview() {
  const [posts, setPosts] = useState<{ id: string | number; text: string }[] | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    void fetch('/api/wall', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!controller.signal.aborted) setPosts(Array.isArray(data?.posts) ? data.posts.slice(0, 2) : [])
      })
      .catch(() => { if (!controller.signal.aborted) setPosts([]) })
    return () => controller.abort()
  }, [])

  if (!posts) return <div role="status" className="w-full space-y-4 p-4">
    <span className="sr-only">Loading Wall preview</span>
    <Skeleton className="h-16" /><Skeleton className="h-16" />
  </div>
  return <div className="w-full divide-y divide-white/10 px-4">
    {posts.length === 0 && <p className="text-center font-display text-xl font-bold text-[#f5accb]">What are you leaving in 2026?</p>}
    {posts.map(post => <div key={post.id} className="py-3">
      <p className="text-xs font-semibold text-[#f5accb]">Anonymous</p>
      <p className="mt-1 line-clamp-3 text-sm leading-[1.55] wrap-anywhere">{post.text}</p>
    </div>)}
  </div>
}

export default function MenuPreview({ route }: { route: '/wish' | '/wrapped' | '/map' | '/wall' }) {
  switch (route) {
    case '/wish':
      return <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#241912] px-4 text-center">
        <p className="text-xs font-bold tracking-widest text-gold">MY 2027 WISH</p>
        <p className="font-display text-2xl leading-tight font-bold text-[#ffe1a2]">To Amina</p>
        <p className="max-w-[24ch] text-sm leading-[1.55]">May 2027 bring you good news, long laughs and more time with the people you love.</p>
        <p className="text-sm font-semibold text-gold">From Tobi</p>
      </div>
    case '/wrapped':
      return <div className="flex h-full w-full flex-col justify-center gap-3 bg-[#211632] px-3 text-center">
        <p className="text-xs font-bold tracking-widest text-[#d8b6ff]">MY 2026 WRAPPED</p>
        <p className="font-display text-2xl leading-tight font-bold text-[#e3caff]">Plot Twist Champion</p>
        <p className="text-sm leading-[1.55]">My year in a word: Growth<br />Biggest win: My first flat<br />I survived: All of the above<br />On repeat: Essence<br />2027 energy: Peace</p>
      </div>
    case '/map':
      return <svg aria-hidden="true" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full bg-[#122328]">
        <defs>
          <pattern id="city-blocks" width="66" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-22)">
            <path d="M0 0H66V46H0Z M22 0V46 M0 23H66" fill="none" stroke="#294147" strokeWidth="2" />
          </pattern>
        </defs>
        <rect width="320" height="240" fill="url(#city-blocks)" />
        <path d="M5 40L66 15L83 57L22 82Z M214 197L295 164L317 219L236 252Z" fill="#22473e" />
        <path d="M-20 207C74 222 68 115 173 123S227 18 346 43" stroke="#195067" strokeWidth="26" fill="none" />
        <g fill="none" stroke="#48666b" strokeWidth="5">
          <path d="M-10 127L330 -10M-10 260L330 123M46 -10L153 256M161 -10L268 256" />
          <path d="M-10 159Q130 108 181 146T343 213" stroke="#789693" />
        </g>
        {[[105, 97, '#96dbce'], [164, 154, '#f5ca70'], [222, 94, '#c9a6ff']].map(([x, y, color]) =>
          <g key={x} transform={`translate(${x} ${y})`} fill={String(color)}>
            <ellipse rx="13" ry="5" opacity=".3" />
            <path d="M0 0C-3-4-14-15-14-24a14 14 0 1 1 28 0C14-15 3-4 0 0Z" stroke="#122328" strokeWidth="2" />
            <circle cy="-24" r="5" fill="#122328" />
          </g>
        )}
      </svg>
    case '/wall':
      return <WallPreview />
  }
}
