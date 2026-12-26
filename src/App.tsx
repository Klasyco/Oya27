'use client'

import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, CodeXml, Gift, Globe2, MapPin, Menu, MessageCircle, Sparkle, Sparkles, X } from 'lucide-react'
import Countdown from '../components/Countdown'
import { CommunityMap, Dev, Wall, Wish, Wrapped } from './experiences'

const features = [
  { route: '/wish', nav: 'Wishes', title: 'Wish Generator', description: 'Send a little midnight magic with a personalized New Year card.', cta: 'Make a wish', icon: Gift, color: '#f5ca70', bg: '#241a1d', line: '#443129' },
  { route: '/wrapped', nav: 'Wrapped', title: '2026 Wrapped', description: 'Five questions. One shareable story. Your 2026, made yours.', cta: 'Get wrapped', icon: Sparkles, color: '#c9a6ff', bg: '#201631', line: '#38274e' },
  { route: '/map', nav: 'Community Map', title: 'Community Map', description: 'Explore community locations as people add them.', cta: 'Explore the map', icon: MapPin, color: '#96dbce', bg: '#132222', line: '#24413e' },
  { route: '/wall', nav: 'The Wall', title: 'The Wall', description: 'Say it, forgive it, or let it go. Leave it in 2026, anonymously.', cta: 'Visit the wall', icon: MessageCircle, color: '#f5accb', bg: '#251622', line: '#472b40' },
]
const nav = [{ route: '/', nav: 'Home' }, ...features, { route: '/dev', nav: 'Developers' }]
const width = 'mx-auto w-full max-w-[1328px] px-4 sm:px-8 lg:px-12'

function Brand() {
  return <a href="/" className="inline-flex min-h-11 shrink-0 items-center gap-2.5 font-display text-[23px] font-bold tracking-[-0.07em]" aria-label="Oya27 home">
    <span className="grid size-9 place-items-center rounded-[10px] border border-[#6e502d] bg-[#2a1d20] text-gold"><Sparkle size={20} fill="currentColor" strokeWidth={1.5} /></span>
    <span>Oya<span className="text-gold">27</span></span>
  </a>
}

function Header({ path }: { path: string }) {
  const [open, setOpen] = useState(false)
  return <header className="relative z-10 border-b border-white/10 bg-[#100b18]">
    <div className={`${width} flex h-[72px] items-center justify-between gap-5`}>
      <Brand />
      <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
        {nav.map(item => <a key={item.route} href={item.route} aria-current={path === item.route ? 'page' : undefined} className={`inline-flex min-h-11 items-center rounded-lg px-3.5 text-sm font-medium ${path === item.route ? 'bg-[#2b2035] text-gold' : 'text-muted hover:bg-white/5 hover:text-white'}`}>{item.nav}</a>)}
      </nav>
      <span className="ml-auto hidden shrink-0 items-center gap-2 rounded-full border border-[#3d2c48] px-3 py-1.5 text-[12px] font-semibold tracking-wide text-[#e5cffa] sm:inline-flex lg:ml-0"><span className="size-1.5 rounded-full bg-[#bb8cfc] shadow-[0_0_9px_#bb8cfc]" /> 2027 · UTC+1</span>
      <button type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)} className="grid size-11 place-items-center rounded-lg border border-white/15 lg:hidden">{open ? <X size={20} /> : <Menu size={20} />}</button>
    </div>
    {open && <nav id="mobile-nav" aria-label="Mobile navigation" className={`${width} grid grid-cols-2 gap-1 pb-4 lg:hidden`}>{nav.map(item => <a key={item.route} href={item.route} aria-current={path === item.route ? 'page' : undefined} className={`flex min-h-11 items-center rounded-lg px-3 text-sm ${path === item.route ? 'bg-[#2b2035] text-gold' : 'text-muted'}`}>{item.nav}</a>)}</nav>}
  </header>
}

function Home({ live }: { live: boolean }) {
  return <main id="main" className={`${width} pt-4 sm:pt-8`}>
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden rounded-[22px] border border-[#463351] bg-[#1a1027] shadow-[0_18px_100px_-40px_#482267]">
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_top_right,#51305b,transparent_65%),radial-gradient(ellipse_at_bottom_left,#352344,transparent_70%)]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#120a20_0%,rgba(19,11,28,.93)_18%,rgba(19,11,28,.70)_43%,rgba(19,11,28,.06)_100%),linear-gradient(0deg,#100a19_0%,transparent_40%)]" />
      <div className="px-4 pt-6 pb-4 sm:px-11 sm:pt-10 sm:pb-6 lg:px-[54px] lg:pt-16 lg:pb-8">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#755535] bg-[#2b1d27] px-3 py-1.5 text-[12px] font-semibold tracking-[0.16em] text-gold"><Sparkles size={14} /> THE 2027 COUNTDOWN</p>
        <h1 id="hero-title" className="font-poster text-[clamp(2.65rem,10vw,6rem)] leading-none">Oya<span className="bg-linear-to-br from-[#ffe8a8] via-[#f3c46b] to-[#d69743] bg-clip-text text-transparent">27</span><span className="sr-only">: Countdown to 2027</span></h1>
        <p className="mt-4 max-w-[440px] text-[15px] text-[#e0d4e9] sm:text-base leading-[1.55]">A new year. A shared moment. Celebrate the turn of the year together.</p>
        <div className="mt-5 max-w-[472px] sm:mt-6"><Countdown live={live} /></div>
        <div className="mt-5 flex flex-wrap gap-2 sm:mt-6 sm:gap-2.5">
          <a href="#experiences" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-gold px-2.5 sm:px-4 text-sm font-bold text-[#261806] hover:bg-[#ffe0a0]">Explore experiences <ArrowDown size={15} /></a>
          <a href="/wish" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#6b536c] bg-[#21152b]/90 px-2.5 sm:px-4 text-sm font-semibold text-[#f8edff] hover:bg-[#352441]">Send a wish <ArrowRight size={15} /></a>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-[#715779]/35 bg-[#130d1c]/85 px-4 py-3 text-sm text-[#d5c6de] sm:px-11 lg:px-[54px]">
        <span className="inline-flex items-center gap-2"><Globe2 size={15} className="text-gold" /> Midnight · UTC+1</span>
        <span className="inline-flex items-center gap-2 font-display font-medium tracking-wide"><span className="text-gold">✦</span> JAN 01, 2027</span>
      </div>
    </section>
    <section id="experiences" className="scroll-mt-5 py-16 lg:py-24" aria-labelledby="experiences-title">
      <p className="flex items-center gap-2 text-[12px] font-bold tracking-[0.2em] text-gold"><span className="h-px w-5 bg-gold" /> THE CROSSOVER EXPERIENCE</p>
      <h2 id="experiences-title" className="mt-2 font-display text-3xl font-bold tracking-[-0.06em] sm:text-[40px]">Make midnight yours.</h2>
      <p className="mt-2 text-sm leading-[1.55] text-muted">From a wish to a fresh start, there’s more than one way to cross over.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ route, icon: Icon, title, description, color, bg, line, cta }) => <a key={route} href={route} className="group relative isolate flex min-h-[190px] flex-col overflow-hidden rounded-2xl border p-4.5 shadow-sm transition-transform hover:-translate-y-1 sm:p-5" style={{ borderColor: line, background: `linear-gradient(140deg, ${bg}, #15101d 79%)` }}>
          <Icon aria-hidden="true" size={113} strokeWidth={0.75} className="absolute -top-4 -right-4 -z-10 rotate-[-15deg] opacity-[0.10]" style={{ color }} />
          <span className="grid size-10 place-items-center rounded-[10px] border" style={{ color, borderColor: line, backgroundColor: `${color}13` }}><Icon size={20} /></span>
          <h3 className="mt-3 font-display text-xl font-bold tracking-[-0.045em]">{title}</h3>
          <p className="mt-1 mb-3 text-sm leading-[1.55] text-muted">{description}</p>
          <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color }}>{cta} <ArrowUpRight size={15} className="transition-transform group-hover:translate-x-0.5" /></span>
        </a>)}
      </div>
    </section>
    <a href="/dev" className="mb-10 flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-[#33253f] bg-panel px-4 py-3 text-sm leading-[1.55] text-muted hover:border-[#745587] sm:px-5"><CodeXml size={20} className="text-[#c9a6ff]" /> <span><strong className="text-white">Building something?</strong> Embed the countdown on your own site.</span><span className="ml-auto flex items-center gap-1.5 font-semibold text-[#d9bbff]">Developer tools <ArrowUpRight size={16} /></span></a>
  </main>
}

export default function App({ route, live = false }: { route?: string; live?: boolean } = {}) {
  const [path, setPath] = useState(route ?? '/')
  useEffect(() => {
    if (!route) setPath(window.location.pathname.replace(/\/$/, '') || '/')
  }, [route])
  const view = path === '/wish' ? <Wish live={live} /> : path === '/wrapped' ? <Wrapped live={live} /> : path === '/map' ? <CommunityMap /> : path === '/wall' ? <Wall /> : path === '/dev' ? <Dev live={live} /> : null
  return <div className="flex min-h-screen flex-col">
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-gold focus:p-3 focus:text-ink">Skip to content</a>
    <Header path={path} />
    {view ? <main id="main" className={`${width} flex-1 pt-8 pb-12 sm:pt-12`}>{view}</main> : <Home live={live} />}
    <footer className="mt-auto border-t border-white/10 bg-[#100b18]"><div className={`${width} flex flex-wrap items-center justify-between gap-2 py-4`}><Brand /><p className="text-sm leading-[1.55] text-muted">Made for midnight. Shared with everyone.</p><a href="/dev" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted hover:text-gold">Developer tools <ArrowUpRight size={15} /></a></div></footer>
  </div>
}
