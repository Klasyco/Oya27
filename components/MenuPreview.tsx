import { useState } from 'react'
import { samplePosts } from '../lib/demo'

export default function MenuPreview({ route }: { route: '/wish' | '/wrapped' | '/map' | '/wall' }) {
  const [mapFailed, setMapFailed] = useState(false)
  switch (route) {
    case '/wish':
      return <img src="/wish-preview.png" alt="A New Year wish from Tobi to Amina" width={1080} height={1350} loading="lazy" className="absolute inset-0 mx-auto size-full max-w-[310px] object-cover object-bottom" />
    case '/wrapped':
      return <div className="flex h-full w-full flex-col justify-center gap-3 bg-[#211632] px-3 text-center">
        <p className="text-xs font-bold tracking-widest text-[#d8b6ff]">MY 2026 WRAPPED</p>
        <p className="font-display text-2xl leading-tight font-bold text-[#e3caff]">Still Standing</p>
        <p className="text-sm leading-[1.55]">My year in a word: Growth<br />Biggest win: My first flat<br />I survived: A setback<br />On repeat: Essence<br />2027 energy: Peace</p>
      </div>
    case '/map':
      return mapFailed ? <p className="p-4 text-center text-sm">The map couldn’t load. Try again when you’re online.</p> : <>
        <img src="https://tile.openstreetmap.org/10/521/493.png" alt="Lagos and the lagoon" loading="lazy" onError={() => setMapFailed(true)} className="absolute inset-0 size-full object-cover object-[65%_50%] saturate-75" />
        <span className="absolute right-0 bottom-0 bg-ink px-2 py-1 text-[11px]">© OpenStreetMap contributors</span>
      </>
    case '/wall':
      return <div className="w-full divide-y divide-white/10 px-4">
        {samplePosts.slice(0, 2).map(post => <div key={post.id} className="py-3">
          <p className="text-xs font-semibold text-[#f5accb]">Anonymous · Sample</p>
          <p className="mt-1 text-sm leading-[1.55]">{post.text}</p>
        </div>)}
      </div>
  }
}
