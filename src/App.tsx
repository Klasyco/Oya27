'use client'

import { useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, CodeXml, Globe2, Menu, X } from 'lucide-react'
import ThemeToggle from '../components/ThemeToggle'
import Countdown from '../components/Countdown'
import MenuPreview from '../components/MenuPreview'
import { CommunityMap, Dev, Wall, Wish, Wrapped } from './experiences'

const features = [
  { route: '/wish', nav: 'Wish', description: 'Put their name on a New Year card. Send it before midnight.', cta: 'Make a wish', color: '#f5ca70' },
  { route: '/wrapped', nav: 'Wrapped', description: 'Answer seven quick questions. Get your 2026 in one story.', cta: 'Tell my story', color: '#c9a6ff' },
  { route: '/map', nav: 'Map', description: 'Check the map before you head out tonight.', cta: 'Open the map', color: '#96dbce' },
  { route: '/wall', nav: 'The Wall', description: 'What are you leaving in 2026? Write it down without your name.', cta: 'Visit The Wall', color: '#f5accb' },
] as const
const nav = [{ route: '/', nav: 'Home' }, ...features, { route: '/dev', nav: 'Developers' }]
const width = 'mx-auto w-full max-w-[1328px] px-3 sm:px-6 lg:px-12'

function Brand({ compact = false }: { compact?: boolean }) {
  return <a href="/" className={`inline-flex min-h-11 shrink-0 items-center font-display font-bold tracking-[-0.07em] ${compact ? 'gap-1.5 text-[19px] lg:gap-2.5 lg:text-[23px]' : 'gap-2.5 text-[23px]'}`} aria-label="Oya27 home">
    <img src="/logo.svg" alt="" width={36} height={36} className={compact ? 'size-7 lg:size-9' : 'size-9'} />
    <span>Oya<span className="brand-gold gold-fill bg-clip-text text-transparent">27</span></span>
  </a>
}

function Header({ path }: { path: string }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  return <header onKeyDown={event => {
    if (open && event.key === 'Escape') {
      setOpen(false)
      toggle.current?.focus()
    }
  }} className="relative z-10 border-b border-line bg-ink">
    <div className={`${width} flex h-14 items-center justify-between gap-1 max-sm:px-2 min-[360px]:max-sm:px-3 sm:gap-3 lg:h-[72px] lg:gap-4`}>
      <Brand compact />
      <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
        {nav.map(item => <a key={item.route} href={item.route} aria-current={path === item.route ? 'page' : undefined} className={`inline-flex min-h-11 items-center rounded-lg px-2 xl:px-3.5 text-sm font-medium ${path === item.route ? 'bg-active text-gold' : 'text-muted hover:bg-glass hover:text-strong'}`}>{item.nav}</a>)}
      </nav>
      <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border border-pill-edge px-1.5 py-1 text-[10px] font-semibold whitespace-nowrap text-pill min-[360px]:text-[11px] sm:gap-2 sm:px-3 sm:py-1.5 sm:text-[12px] sm:tracking-wide lg:ml-0"><span className="hidden size-1.5 rounded-full bg-[#bb8cfc] min-[360px]:block" /> 2027 · UTC+1</span>
      <div className="flex items-center gap-1 sm:gap-2">
        <ThemeToggle />
        <button ref={toggle} type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)} className="grid size-11 place-items-center rounded-lg border border-line-strong lg:hidden">{open ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
    </div>
    {open && <nav id="mobile-nav" aria-label="Mobile navigation" className={`${width} grid grid-cols-2 gap-1 pb-4 lg:hidden`}>{nav.map(item => <a key={item.route} href={item.route} aria-current={path === item.route ? 'page' : undefined} className={`flex min-h-11 items-center rounded-lg px-3 text-sm ${path === item.route ? 'bg-active text-gold' : 'text-muted'}`}>{item.nav}</a>)}</nav>}
  </header>
}

function Home() {
  return <main id="main" className={`${width} pt-4 sm:pt-8`}>
    <section aria-labelledby="hero-title" className="night relative isolate overflow-hidden rounded-[22px] border border-[#463351] bg-[#1a1027]">
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_top_right,#51305b,transparent_65%),radial-gradient(ellipse_at_bottom_left,#352344,transparent_70%)]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#120a20_0%,rgba(19,11,28,.93)_18%,rgba(19,11,28,.70)_43%,rgba(19,11,28,.06)_100%),linear-gradient(0deg,#100a19_0%,transparent_40%)]" />
      <div className="px-4 pt-6 pb-4 sm:px-11 sm:pt-10 sm:pb-6 lg:px-[54px] lg:pt-16 lg:pb-8">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#755535] bg-[#2b1d27] px-3 py-1.5 text-[12px] font-semibold tracking-[0.16em] text-gold">THE 2027 COUNTDOWN</p>
        <h1 id="hero-title" className="font-poster text-[clamp(2.65rem,10vw,6rem)] leading-none">Oya<span className="gold-fill bg-clip-text text-transparent">27</span><span className="sr-only">: Countdown to 2027</span></h1>
        <p className="mt-4 max-w-[440px] text-[15px] text-[#e0d4e9] sm:text-base leading-[1.55]">Wherever you are, let’s count down to 2027 together.</p>
        <div className="mt-5 max-w-[472px] sm:mt-6"><Countdown /></div>
        <div className="mt-5 flex flex-wrap gap-2 sm:mt-6 sm:gap-2.5">
          <a href="#experiences" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg gold-fill px-2 text-[13px] min-[360px]:px-2.5 min-[360px]:text-sm sm:px-4 font-bold text-[#261806] hover:brightness-110">Take a look <ArrowDown size={15} /></a>
          <a href="/wish" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#6b536c] bg-[#21152b]/90 px-2 text-[13px] min-[360px]:px-2.5 min-[360px]:text-sm sm:px-4 font-semibold text-[#f8edff] hover:bg-[#352441]">Send a wish <ArrowRight size={15} /></a>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-[#715779]/35 bg-[#130d1c]/85 px-4 py-3 text-sm text-[#d5c6de] sm:px-11 lg:px-[54px]">
        <span className="inline-flex items-center gap-2"><Globe2 size={15} className="text-gold" /> Midnight · UTC+1</span>
        <span className="inline-flex items-center gap-2 font-display font-medium tracking-wide">JAN 01, 2027</span>
      </div>
    </section>
    <section id="experiences" className="scroll-mt-5 py-10 sm:py-14 lg:py-24" aria-labelledby="experiences-title">
      <p className="flex items-center gap-2 text-[12px] font-bold tracking-[0.2em] text-gold"><span className="h-px w-5 bg-gold" /> BEFORE MIDNIGHT</p>
      <h2 id="experiences-title" className="mt-2 font-display text-3xl font-bold tracking-[-0.06em] sm:text-[40px]">What’s the plan?</h2>
      <p className="mt-2 text-sm leading-[1.55] text-muted">Send a wish, look back at your year or leave something behind.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {features.map(({ route, nav: title, description, color, cta }) => <a key={route} href={route} aria-label={title} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-glass p-4 backdrop-blur-sm motion-safe:transition-transform motion-safe:hover:-translate-y-1">
          <div className="night relative grid h-60 place-items-center overflow-hidden rounded-xl bg-[#100d18]">
            <MenuPreview route={route} />
          </div>
          <h3 className="mt-4 font-display text-xl font-bold tracking-[-0.045em]">{title}</h3>
          <p className="mt-1 mb-3 text-sm leading-[1.55] text-muted">{description}</p>
          <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: `color-mix(in srgb, ${color} var(--accent-weight), #21112e)` }}>{cta} <ArrowUpRight size={15} className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" /></span>
        </a>)}
      </div>
    </section>
    <a href="/dev" className="mb-10 flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-footer bg-panel px-4 py-3 text-sm leading-[1.55] text-muted hover:border-[#745587] sm:px-5"><CodeXml size={20} className="text-code" /> <span><strong className="text-strong">Have a website?</strong> Add the countdown to it.</span><span className="ml-auto flex items-center gap-1.5 font-semibold text-dev">Developer tools <ArrowUpRight size={16} /></span></a>
  </main>
}

export default function App({ route: path }: { route: string }) {
  const view = path === '/wish' ? <Wish /> : path === '/wrapped' ? <Wrapped /> : path === '/map' ? <CommunityMap /> : path === '/wall' ? <Wall /> : path === '/dev' ? <Dev /> : null
  return <div className="flex min-h-screen flex-col">
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-gold focus:p-3 focus:text-ink">Skip to content</a>
    <Header path={path} />
    {view ? <main id="main" className={`${width} flex-1 pt-3 pb-6 sm:pt-4 lg:pt-12 lg:pb-12`}>{view}</main> : <Home />}
    <footer className="mt-auto border-t border-line bg-ink"><div className={`${width} flex flex-col items-center justify-between gap-2 py-4 sm:flex-row`}><Brand /><p className="text-sm leading-[1.55] text-muted">See you in 2027.</p><a href="/dev" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted hover:text-gold">Developer tools <ArrowUpRight size={15} /></a></div></footer>
  </div>
}
