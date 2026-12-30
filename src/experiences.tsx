import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, CodeXml, Copy, Gift, MapPin, MessageCircle, Play } from 'lucide-react'
import type { Map as LeafletMap } from 'leaflet'
import { celebrate } from '../components/Fireworks'
import { track } from '../lib/metrics'
import { versionImage } from '../lib/deployment'
import SelectField from '../components/SelectField'
import Skeleton, { CardSkeleton, ListSkeleton } from '../components/Skeleton'
import CelebrationVideo from '../components/CelebrationVideo'
import ShareButtons, { CardPreview } from '../components/ShareButtons'
import { addressKeys, addressLabels, formatAddress, parseAddress, type Address } from '../lib/spot-address'
import { wrappedText, palettes, parseCard, type Card } from '../lib/cards'
import { energyOptions, survivedOptions, wrappedTitle } from '../lib/wrapped'
import { sanitizeText } from '../lib/sanitize'
import { categories, reportReasons, spotKeys, spotTypes, type Category, type SpotType } from '../lib/community'
import { localWish, relationships, wishesByTone, wishOptions } from '../lib/wishes-cache'

const surface = 'min-w-0 rounded-2xl border border-surface bg-panel px-3 py-4 sm:p-6'
const control = 'mt-1.5 block min-h-11 w-full min-w-0 rounded-lg border border-input-edge bg-input px-3 py-2 text-base lg:text-sm text-strong placeholder:text-placeholder'
const action = 'inline-flex min-h-11 w-full min-w-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-center text-sm wrap-anywhere sm:w-auto'
const primary = `${action} gold-fill font-bold text-[#261806] hover:brightness-110 disabled:opacity-65`
const secondary = `${action} border border-button-edge bg-button font-semibold text-strong hover:bg-button-hover`
const pair = 'grid grid-cols-1 items-start gap-3 sm:gap-5 lg:grid-cols-2'
const field = 'block min-w-0 text-sm font-semibold text-field wrap-anywhere'

function Heading({ eyebrow, title, description, icon }: { eyebrow: string; title: string; description: string; icon?: ReactNode }) {
  return <div className="relative isolate mb-4 overflow-hidden rounded-2xl border border-heading bg-ink px-4 py-3 sm:p-5 lg:mb-6 lg:rounded-[22px] lg:p-8">
    <a href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-gold"><ArrowLeft size={16} /> Back to countdown</a>
    <div className="mt-2 flex items-center gap-2 text-[12px] font-bold tracking-[0.19em] text-gold">{icon} {eyebrow}</div>
    <h1 className="mt-2 font-display text-[clamp(2rem,7vw,4.4rem)] leading-none font-bold tracking-[-0.065em]">{title}</h1>
    <p className="mt-2 max-w-2xl text-sm leading-[1.55] text-description sm:text-base">{description}</p>
  </div>
}

function Result({ card, fallback, busy }: { card: Card | null; fallback: Card; busy: boolean }) {
  return <section className={surface}>
    <p role="status" className="mb-4 text-center text-sm font-semibold text-muted">{busy ? 'Creating your card…' : card ? 'Your card is ready' : 'Card preview'}</p>
    {busy ? <CardSkeleton wrapped={fallback.kind === 'wrapped'} /> : <CardPreview card={card ?? fallback} />}
    {!busy && card && <ShareButtons key={JSON.stringify(card)} card={card} />}
  </section>
}

function useSharedCard(kind: Card['kind']) {
  const [card, setCard] = useState<Card | null>(null)
  useEffect(() => { setCard(parseCard(kind, new URLSearchParams(window.location.search))) }, [kind])
  return [card, setCard] as const
}

async function requestGeneration(route: 'wish-text' | 'wrapped-title', input: Record<string, string>) {
  try {
    const response = await fetch('/api/' + route, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(11000),
    })
    if (!response.ok) return null
    const data = await response.json()
    const value = route === 'wish-text' ? data.text : data.title
    if (typeof value !== 'string' || !value.trim()) return null
    const source = data.source === 'cache' ? 'cache' : data.source === 'gemini' ? 'gemini' : 'fallback'
    return { value, source } as const
  } catch {
    return null
  }
}

export function Wish() {
  const [card, setCard] = useSharedCard('wish')
  const [theme, setTheme] = useState<Card['theme']>('gold')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const lastWish = useRef<{ relationship: string; tone: string; text: string } | null>(null)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const from = sanitizeText(String(form.get('from') ?? ''), 36)
    const to = sanitizeText(String(form.get('to') ?? ''), 36)
    if (!from || !to) { setError('Enter both names to make your wish.'); return }
    const options = wishOptions(String(form.get('tone')), String(form.get('relationship')))
    if (!options) { setError('Choose a tone and relationship.'); return }
    setError('')
    setBusy(true)
    const { tone, relationship } = options
    const last = lastWish.current
    const previous = last?.tone === tone && last.relationship === relationship ? last.text : ''
    const generated = await requestGeneration('wish-text', { tone, relationship, previous })
    const text = generated?.value ?? localWish(tone, relationship, previous)
    track('wish_generated', generated?.source ?? 'fallback')
    lastWish.current = { tone, relationship, text }
    setCard({ kind: 'wish', from, title: `To ${to}`, text, theme })
    setBusy(false)
    celebrate()
  }
  return <>
    <Heading eyebrow="NEW YEAR CARDS" title="Wish" description="Who made your year? Put their name on a card and send it to them." icon={<Gift size={17} />} />
    <div className={pair}>
      <form className={surface} onSubmit={submit}>
        <h2 className="mb-4 font-display text-2xl font-bold">Make it personal.</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={field}>Your name<input required name="from" maxLength={36} className={control} placeholder="e.g. Tobi" /></label>
          <label className={field}>Recipient’s name<input required name="to" maxLength={36} className={control} placeholder="e.g. Amina" /></label>
          <SelectField label="Relationship" name="relationship" options={Object.keys(relationships)} />
          <SelectField label="Tone" name="tone" options={Object.keys(wishesByTone)} />
        </div>
        <div className="mt-3">
          <SelectField label="Card template" name="template" options={Object.keys(palettes) as Card['theme'][]}
            value={theme} onChange={setTheme} display={key => palettes[key].label} />
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
        <button className={`${primary} mt-6`} disabled={busy}>{busy ? 'Creating…' : 'Make my wish'}</button>
      </form>
      <Result busy={busy} card={card} fallback={{ kind: 'wish', title: 'To Amina', from: 'Tobi', theme, text: wishesByTone.Sweet[0] }} />
    </div>
  </>
}

const questions = [
  { prompt: 'One word for 2026?', placeholder: 'e.g. Transformative' },
  { prompt: 'What was your biggest win?', placeholder: 'e.g. I finally moved into my own place' },
  { prompt: 'What did you make it through?', options: survivedOptions },
  { prompt: 'What song was on repeat?', placeholder: 'e.g. a song you loved' },
  { prompt: 'What’s your 2027 energy?', options: energyOptions },
]

export function Wrapped() {
  const [card, setCard] = useSharedCard('wrapped')
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState(['', '', '', '', ''])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const focus = useRef<HTMLHeadingElement>(null)
  const question = questions[step]
  function update(value: string) {
    setError('')
    setAnswers(a => a.map((old, index) => index === step ? value : old))
  }
  function move(index: number) { setError(''); setStep(index); requestAnimationFrame(() => focus.current?.focus()) }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (!sanitizeText(answers[step], step === 0 ? 25 : 75)) { setError('Add an answer to continue.'); return }
    if (step < questions.length - 1) { move(step + 1); return }
    setBusy(true)
    const [word, win, survived, song, energy] = answers.map((answer, index) => sanitizeText(answer, index === 0 ? 25 : 75))
    const generated = await requestGeneration('wrapped-title', { survived, energy })
    // Legacy titles still decode old cards verbatim. Keep new offline titles within 3–5 words.
    const offline = wrappedTitle(survived, energy)
    const words = offline.split(/\s+/).length
    const title = generated?.value ?? (words >= 3 && words <= 5 ? offline : 'My Year in Full')
    track('wrapped_completed')
    setCard({ kind: 'wrapped', from: '', title, theme: 'purple', text: wrappedText([word, win, survived, song, energy]) })
    setBusy(false)
    celebrate()
  }
  return <>
    <Heading eyebrow="YOUR 2026" title="Wrapped" description="Five quick questions about your year. Then you’ll have a story you can share." />
    <div className={pair}>
      <form className={surface} onSubmit={submit}>
        <label htmlFor="wrapped-progress" className="text-sm font-semibold text-gold">Question {step + 1} of {questions.length}</label>
        <progress id="wrapped-progress" className="mt-2 block h-2 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-track [&::-webkit-progress-value]:bg-gold [&::-moz-progress-bar]:bg-gold" max={questions.length} value={step + 1} />
        <h2 tabIndex={-1} ref={focus} id="question" className="mt-5 font-display text-2xl font-bold">{question.prompt}</h2>
        {question.options ? <SelectField key={step} label={question.prompt} labelId="question"
          options={question.options} value={answers[step]} onChange={update} placeholder="Choose an answer" required /> : <input key={step} aria-labelledby="question" className={`${control} mt-3`} value={answers[step]} onChange={event => update(event.target.value)} maxLength={step === 0 ? 25 : 75} placeholder={question.placeholder} />}
        {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {step > 0 && <button className={secondary} type="button" onClick={() => move(step - 1)}><ArrowLeft size={16} /> Back</button>}
          <button className={primary} disabled={busy}>{busy ? 'Wrapping…' : step === 4 ? 'Make my Wrapped' : 'Next question'} <ArrowRight size={16} /></button>
          {card && <button type="button" className={secondary} onClick={() => { window.history.replaceState(window.history.state, '', window.location.pathname); setCard(null); setAnswers(['', '', '', '', '']); move(0) }}>Start over</button>}
        </div>
      </form>
      <Result busy={busy} card={card} fallback={{ kind: 'wrapped', from: '', title: 'Plot Twist Champion', theme: 'purple', text: 'My 2026 in a word: Growth\nBiggest win: Showing up for myself\nI survived: All of the above\nOn repeat: Essence\n2027 energy: Peace' }} />
    </div>
  </>
}

type WallPost = { id: string; text: string; category: Category; created_at: string }

function wallPost(row: Record<string, unknown>): WallPost | null {
  const category = categories.find(item => item.toLowerCase() === row.category)
  if (!category || (typeof row.id !== 'string' && typeof row.id !== 'number') ||
      typeof row.text !== 'string' || typeof row.created_at !== 'string') return null
  return { id: String(row.id), category, text: row.text, created_at: row.created_at }
}

function mergePosts(current: WallPost[], incoming: WallPost[]) {
  const unique = new Map([...incoming, ...current].map(post => [post.id, post]))
  return [...unique.values()].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 100)
}

function ReportDialog({ target, id, onClose }: { target: 'post' | 'spot'; id: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [state, setState] = useState<'ready' | 'sending' | 'sent'>('ready')
  const [error, setError] = useState('')
  useEffect(() => { dialog.current?.showModal() }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state !== 'ready') return
    const form = new FormData(event.currentTarget)
    if (!form.get('reason')) { setError('Choose a reason.'); return }
    setState('sending')
    setError('')
    try {
      const response = await fetch('/api/report', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, id, reason: form.get('reason'), website: form.get('website') }),
      })
      const data = await response.json()
      if (response.ok && data.ok) { setState('sent'); return }
      setError(data.error || 'Please try again.')
    } catch {
      setError('Couldn’t send your report. Please try again.')
    }
    setState('ready')
  }

  return <dialog ref={dialog} onClose={onClose} aria-labelledby="report-title"
    className={`${surface} m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto overscroll-contain text-strong backdrop:bg-black/75`}>
    <h2 id="report-title" className="font-display text-xl font-bold">Report this {target}</h2>
    <p role="status" className="text-sm empty:mt-0 mt-3">{state === 'sent' && 'Thanks. Your report was sent for review.'}</p>
    {state !== 'sent' && <form id="report-form" onSubmit={submit}>
        <input hidden name="website" tabIndex={-1} autoComplete="off" />
        <div className="mt-4">
          <SelectField label="Reason" name="reason" options={reportReasons} placeholder="Choose a reason"
            required disabled={state === 'sending'} onChange={() => setError('')} />
        </div>
        {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}
      </form>}
    <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
      <button type="button" className={secondary} onClick={() => dialog.current?.close()}>{state === 'sent' ? 'Done' : 'Cancel'}</button>
      {state !== 'sent' && <button form="report-form" className={primary} disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send report'}</button>}
    </div>
  </dialog>
}

export function Wall() {
  const [reportId, setReportId] = useState<string | null>(null)
  const [{ posts, announcement }, setWall] = useState({ posts: [] as WallPost[], announcement: '' })
  const pendingInserts = useRef<WallPost[] | null>(null)
  const addPosts = useCallback((incoming: WallPost[], live = false) => {
    setWall(current => {
      const merged = mergePosts(current.posts, incoming)
      const fresh = live && incoming.find(post =>
        !current.posts.some(item => item.id === post.id) && merged.some(item => item.id === post.id))
      return { posts: merged, announcement: fresh ? fresh.id : current.announcement }
    })
  }, [])
  const [feed, setFeed] = useState<'loading' | 'ready' | 'error'>('loading')
  const [category, setCategory] = useState<Category>('Drop')
  const [filter, setFilter] = useState<Category | 'All'>('All')
  const [text, setText] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let disconnect: (() => void) | undefined
    async function load() {
      try {
        const response = await fetch('/api/wall', { cache: 'no-store', signal })
        if (!response.ok) throw new Error()
        const data = await response.json()
        const rows = Array.isArray(data) ? data : data.posts
        if (!Array.isArray(rows)) throw new Error()
        const incoming = rows.map(wallPost).filter((post): post is WallPost => post !== null)
        if (rows.length && !incoming.length) throw new Error()
        if (signal.aborted) return
        addPosts(incoming)
        setFeed('ready')
      } catch {
        if (!signal.aborted) setFeed(current => current === 'ready' ? current : 'error')
      }
    }
    void load()
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (url && key) {
      void import('@supabase/supabase-js').then(({ createClient }) => {
        if (signal.aborted) return
        const client = createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        })
        const channel = client.channel('wall-approved-posts')
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts', filter: 'approved=eq.true' }, ({ new: row }) => {
            if (signal.aborted || row.approved !== true) return
            const post = wallPost(row)
            if (!post) return
            // An INSERT can arrive before our POST response identifies our own post.
            if (pendingInserts.current) pendingInserts.current.push(post)
            else addPosts([post], true)
          })
          .subscribe(state => {
            // Catch inserts between the initial GET and subscription, and after reconnects.
            if (!signal.aborted && state === 'SUBSCRIBED') void load()
          })
        disconnect = () => { void client.removeChannel(channel) }
      }).catch(() => console.warn('[wall] Live updates unavailable'))
    }
    return () => { controller.abort(); disconnect?.() }
  }, [addPosts])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError(''); setStatus('')
    const content = text.trim()
    if (!content) { setError('Write something before posting.'); return }
    if (!categories.includes(category)) { setError('Choose a category before posting.'); return }
    pendingInserts.current = []
    setBusy(true)
    try {
      const response = await fetch('/api/wall', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: content, category: category.toLowerCase(), website: new FormData(event.currentTarget).get('website') }),
      })
      const data = await response.json()
      if (!response.ok || !data.ok) {
        setError(data.error || 'Couldn’t share your post. Please try again.')
        return
      }
      const post = wallPost(data.post)
      if (!post) throw new Error()
      addPosts([post])
      track('wall_posted')
      setText('')
      setFilter('All')
      setStatus('Your anonymous post is on the wall.')
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) void import('canvas-confetti').then(({ default: confetti }) => confetti({
        particleCount: 32, spread: 58, origin: { y: 0.64 }, colors: ['#f5cb73', '#c9a6ff', '#fff2b9', '#de7cf1'],
        zIndex: 1000, disableForReducedMotion: true,
      })).catch(() => {})
    } catch {
      setError('Couldn’t share your post. Please try again.')
    } finally {
      const inserts = pendingInserts.current
      pendingInserts.current = null
      if (inserts?.length) addPosts(inserts, true)
      setBusy(false)
    }
  }
  const visible = posts.filter(post => filter === 'All' || filter === post.category)
  const colors: Record<Category, string> = {
    Confess: '#f4aac9', Forgive: '#d7afff', Drop: '#f5cb73', Grateful: '#86efac',
    Manifest: '#93c5fd', Lesson: '#fdba74', Prayer: '#c4b5fd', Funny: '#fde68a', Advice: '#67e8f9',
  }
  return <>
    <Heading eyebrow="LEAVE IT IN 2026" title="The Wall" description="What do you want to get off your chest before midnight?" icon={<MessageCircle size={17} />} />
    <form onSubmit={submit} className={surface}>
      <input hidden name="website" tabIndex={-1} autoComplete="off" />
      <label className={field}>What are you leaving behind?<textarea className={`${control} block min-h-24 resize-y`} value={text} disabled={busy} maxLength={240} onChange={event => setText(event.target.value)} placeholder="I’m leaving behind…" /></label>
      <div className="mt-2 flex items-start justify-between gap-3 text-sm text-muted"><span>Posts are anonymous. Leave out names and contact details.</span><span className="shrink-0 tabular-nums">{text.length}/240</span></div>
      <div className="mt-4 sm:max-w-xs">
        <SelectField label="Category" options={categories} value={category} onChange={setCategory} />
      </div>
      <button className={`${primary} mt-5`} disabled={busy}>{busy ? 'Posting…' : 'Post anonymously'} <ArrowRight size={16} /></button>
      {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
      <p role="status" className="mt-3 text-sm text-gold empty:mt-0">{status}</p>
    </form>
    <div className="mt-6 mb-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <h2 className="font-display text-2xl font-bold">On the wall <span className="text-sm text-muted">({visible.length})</span></h2>
      <div className="w-full sm:w-56">
        <SelectField label="Filter by category" options={['All', ...categories] as const} value={filter} onChange={setFilter} />
      </div>
    </div>
    {posts.length === 0 && (feed === 'loading' ? <ListSkeleton wall /> : <p role="status" className="text-sm text-muted">
      {feed === 'ready' ? 'The wall is quiet. Leave something in 2026.' : 'Couldn’t load the wall. Please try again later.'}
    </p>)}
    <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {announcement && <span key={announcement}>New post on the wall</span>}
    </div>
    <div className="columns-1 gap-4 [overflow-anchor:none] sm:columns-2 lg:columns-3">{visible.map(post => <article key={post.id} className={`${surface} mb-4 break-inside-avoid`}>
      <span className="rounded-full border px-2.5 py-1 text-[12px] font-semibold" style={{ color: `color-mix(in srgb, ${colors[post.category]} var(--accent-weight), #21112e)`, borderColor: `${colors[post.category]}66` }}>{post.category}</span>
      <p className="mt-3 text-sm leading-[1.55] whitespace-pre-wrap [overflow-wrap:anywhere]">{post.text}</p>
      <div className="mt-1 flex items-center justify-between text-sm text-muted">
        Anonymous
        <button type="button" className="min-h-11 px-2 text-sm underline-offset-4 hover:text-gold hover:underline" onClick={() => setReportId(post.id)}>Report</button>
      </div>
    </article>)}</div>
    {reportId && <ReportDialog target="post" id={reportId} onClose={() => setReportId(null)} />}
  </>
}

const spotColors: Record<SpotType, string> = {
  church: '#a78bfa', club: '#f472b6', fireworks: '#fbbf24', party: '#fb7185', concert: '#fb923c',
  beach: '#22d3ee', rooftop: '#60a5fa', vigil: '#c4b5fd', 'house-party': '#a3e635', other: '#34d399',
}
type Spot = Partial<Record<keyof Address, string | null>> & {
  id: string | number
  name: string
  type: SpotType
  area: string | null
  address_text?: string | null
  lat: number | null
  lng: number | null
  start_time: string | null
  rsvp_count: number | null
}
type Coordinates = { lat: number; lng: number; recenter?: boolean; label?: string }

function spotAddress(spot: Spot) {
  const address = parseAddress(spot)
  return address ? formatAddress(address) : spot.address_text?.trim() || ''
}

function MapCanvas({ spots, coords, onPick, onEdit }: {
  onEdit: (spot: Spot) => void
  spots: Spot[] | null
  coords: Coordinates | null
  onPick: (value: Coordinates) => void
}) {
  const node = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<{ instance: LeafletMap; L: typeof import('leaflet') } | null>(null)
  const tiles = useRef<import('leaflet').TileLayer | null>(null)
  const [tileState, setTileState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const container = node.current
    if (!container) return
    let alive = true
    let frame = 0
    let observer: ResizeObserver | undefined
    let instance: LeafletMap | undefined
    void import('leaflet').then(L => {
      if (!alive) return
      const failedTiles = new Set<HTMLElement>()
      const layer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        subdomains: ['a', 'b', 'c'],
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      })
      function updateTiles() {
        if (alive) setTileState(failedTiles.size ? 'failed' : layer.isLoading() ? 'loading' : 'ready')
      }
      layer.on('loading load', updateTiles)
      layer.on('tileerror', event => {
        if (!alive) return
        // Log once per failure group without recording the viewed coordinates.
        if (!failedTiles.size) console.warn('[map] OpenStreetMap tile failed', { zoom: event.coords.z })
        failedTiles.add(event.tile)
        updateTiles()
      })
      layer.on('tileunload', event => { if (failedTiles.delete(event.tile)) updateTiles() })
      function resize() {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => instance?.invalidateSize({ animate: false, debounceMoveend: true }))
      }
      const layout = () => {
        if (!alive || !container.clientWidth || !container.clientHeight) return
        if (!instance) {
          const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
          instance = L.map(container, {
            scrollWheelZoom: false, zoomAnimation: motion, fadeAnimation: motion, markerZoomAnimation: motion, inertia: motion,
          }).setView([9.0820, 8.6753], 6)
          instance.on('click', event => {
            const { lat, lng } = event.latlng.wrap()
            if (Math.abs(lat) <= 90) onPick({ lat, lng })
          })
          tiles.current = layer.addTo(instance)
          setMap({ instance, L })
        }
        resize()
      }
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(layout)
        observer.observe(container)
      }
      layout()
    }).catch(() => {
      if (!alive) return
      console.warn('[map] Leaflet initialization failed')
      setTileState('failed')
    })
    return () => {
      alive = false
      observer?.disconnect()
      cancelAnimationFrame(frame)
      tiles.current = null
      instance?.remove()
    }
  }, [onPick, attempt])

  function retryMap() {
    setTileState('loading')
    if (!tiles.current) {
      setAttempt(value => value + 1)
      return
    }
    // Retry via OSM's canonical host, preserving the current view and markers.
    tiles.current.setUrl('https://tile.openstreetmap.org/{z}/{x}/{y}.png', false)
  }

  useEffect(() => {
    if (!map || !spots) return
    const { instance, L } = map
    const pins = L.layerGroup().addTo(instance)
    for (const spot of spots) {
      if (spot.lat == null || spot.lng == null) continue
      const label = document.createElement('span')
      label.textContent = [spot.name, spot.area, spot.start_time].filter(Boolean).join(' · ')
      for (const line of [spotAddress(spot), spot.bus_stop && 'Closest bus stop: ' + spot.bus_stop]) {
        if (!line) continue
        const address = document.createElement('small')
        address.className = 'block wrap-anywhere'
        address.textContent = line
        label.append(address)
      }
      const edit = document.createElement('a')
      edit.href = '#submit-place'
      edit.className = 'flex min-h-11 items-center underline'
      edit.textContent = 'Suggest edit / report'
      edit.onclick = event => {
        event.preventDefault()
        instance.closePopup()
        onEdit(spot)
      }
      label.append(edit)
      const pin = document.createElement('div')
      pin.style.cssText = 'width:22px;height:22px;border:2px solid white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 6px #0008'
      pin.style.backgroundColor = spotColors[spot.type]
      const icon = L.divIcon({ html: pin, className: '', iconSize: [22, 22], iconAnchor: [11, 26], popupAnchor: [0, -26] })
      L.marker([spot.lat, spot.lng], { icon, title: spot.name }).bindPopup(label).addTo(pins)
    }
    return () => { pins.remove() }
  }, [map, spots, onEdit])

  useEffect(() => {
    if (!map || !coords) return
    const { lat, lng } = coords
    if (coords.recenter) map.instance.setView([lat, lng], Math.max(15, map.instance.getZoom()), { animate: false })
    const icon = map.L.divIcon({
      className: 'flex items-center justify-center',
      html: '<span class="block size-5 rounded-full border-2 border-white bg-[#171020] shadow-md"></span>',
      iconSize: [40, 40], iconAnchor: [20, 20],
    })
    const marker = map.L.marker([lat, lng], { icon, draggable: true, title: 'Drag to adjust location', zIndexOffset: 1000 })
      .addTo(map.instance)
    marker.on('dragend', () => {
      const point = marker.getLatLng().wrap()
      if (Math.abs(point.lat) <= 90) onPick({ lat: point.lat, lng: point.lng })
    })
    return () => { marker.remove() }
  }, [map, coords, onPick])

  return <div className="relative min-w-0">
    <div className="relative h-[360px] w-full rounded-xl bg-map sm:h-[420px] lg:h-[480px]">
      {tileState === 'loading' && <Skeleton className="pointer-events-none absolute inset-0" />}
      <div ref={node} aria-label="Map of Nigeria and West Africa" className="relative isolate h-full w-full overflow-hidden rounded-xl border border-map-edge !bg-transparent [&_.leaflet-tile-pane]:brightness-[.79] [&_.leaflet-tile-pane]:saturate-[.68]" />
    </div>
    {tileState === 'loading' && <p role="status" className="pointer-events-none absolute top-3 right-3 z-10 rounded-lg bg-ink/95 px-3 py-2 text-sm text-gold">Loading map…</p>}
    {tileState === 'failed' && <div role="status" className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold/30 bg-panel p-3 text-sm">
      <p className="min-w-0 flex-1 basis-44">Map couldn’t load fully. You can still search for an address.</p>
      <button type="button" className={secondary} onClick={retryMap}>Retry map</button>
    </div>}
  </div>
}

function SpotRow({ spot, hidden }: { spot: Spot; hidden: boolean }) {
  const key = `oya27_rsvp_${spot.id}`
  function alreadyGoing() {
    try { return localStorage.getItem(key) !== null }
    catch { return false }
  }
  const [count, setCount] = useState(spot.rsvp_count ?? 0)
  const [state, setState] = useState<'idle' | 'busy' | 'done'>(() => alreadyGoing() ? 'done' : 'idle')
  const [error, setError] = useState('')
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== key || event.newValue === null) return
      setState('done')
      setCount(current => Math.max(current, Number(event.newValue) || 0))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [key])

  async function rsvp() {
    if (state !== 'idle') return
    setState('busy')
    setError('')
    async function save() {
      if (alreadyGoing()) {
        setState('done')
        return
      }
      track('rsvp_clicked')
      const response = await fetch('/api/spots/rsvp', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: spot.id }),
      })
      const data = await response.json()
      if (!response.ok || !data.ok || typeof data.rsvp_count !== 'number') {
        setError(data.error || 'Couldn’t save your RSVP. Please try again.')
        setState('idle')
        return
      }
      setCount(data.rsvp_count)
      setState('done')
      try { localStorage.setItem(key, String(data.rsvp_count)) }
      catch { setError('RSVP saved. Your browser couldn’t remember it for next time.') }
    }
    try {
      // Serialize simultaneous clicks from multiple tabs where Web Locks is available.
      if (navigator.locks) await navigator.locks.request(key, save)
      else await save()
    } catch {
      setError('Couldn’t save your RSVP. Please try again.')
      setState('idle')
    }
  }
  const address = spotAddress(spot)
  const destination = spot.lat != null && spot.lng != null
    ? `${spot.lat},${spot.lng}` : encodeURIComponent(address)
  return <li hidden={hidden} className="space-y-2 py-4 wrap-anywhere">
    <div className="flex items-center gap-2 text-sm text-muted">
      <span className="size-3 rounded-full" style={{ backgroundColor: spotColors[spot.type] }} />{spotTypes[spot.type]}
    </div>
    <h3 className="font-display text-lg font-bold">{spot.name}</h3>
    <p className="text-sm text-muted">{spot.area || 'Area to be confirmed'} · {spot.start_time || 'Time to be confirmed'}</p>
    {address && <p className="text-sm text-muted wrap-anywhere">{address}</p>}
    {spot.bus_stop && <p className="text-sm text-muted">Closest bus stop: {spot.bus_stop}</p>}
    <p aria-live="polite" className="text-sm">{count} going</p>
    <div className="flex flex-wrap gap-2">
      <button className={primary} disabled={state !== 'idle'} onClick={rsvp}>{state === 'done' ? "You're going" : state === 'busy' ? 'Saving…' : 'RSVP'}</button>
      {destination && <a className={secondary} href={`https://www.google.com/maps/dir/?api=1&destination=${destination}`} target="_blank" rel="noopener noreferrer">Get Directions</a>}
    </div>
    {error && <p role="alert" className="text-sm text-error">{error}</p>}
  </li>
}

async function geocode(q: string, city: string, signal: AbortSignal) {
  const params = new URLSearchParams({ q })
  if (city) params.set('city', city)
  const response = await fetch('/api/geocode?' + params, { signal })
  if (!response.ok) throw new Error('Geocoding unavailable')
  const { results }: { results: { lat: number; lng: number; displayName: string }[] } = await response.json()
  return results.slice(0, 5).map(({ lat, lng, displayName }) => ({ lat, lng, label: displayName }))
}

function AddressSearch({ onManual, onPick }: {
  onManual: (address: string) => void
  onPick: (point: Coordinates) => void
}) {
  type Place = { label: string; lat: number; lng: number; city?: string }
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const container = useRef<HTMLDivElement>(null)
  const [message, setMessage] = useState('')
  const [searching, setSearching] = useState(false)
  const [suggest, setSuggest] = useState(false)
  const [active, setActive] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const pending = useRef<AbortController | null>(null)
  const term = query.trim().toLowerCase()

  useEffect(() => () => pending.current?.abort(), [])

  const dismiss = useCallback(() => {
    pending.current?.abort()
    setActive(-1)
    setSuggest(false)
    setResults([])
    setMessage('')
  }, [])

  useEffect(() => {
    if (!suggest && !results.length && !searching) return
    function outside(event: Event) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) dismiss()
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside)
    }
  }, [suggest, results.length, searching, dismiss])

  useEffect(() => {
    if (active >= 0) document.getElementById('address-option-' + active)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  useEffect(() => {
    if (!suggest || term.length < 3) return
    const controller = new AbortController()
    const { signal } = controller
    const timer = setTimeout(async () => {
      let places: Place[] = []
      let guidance = 'No suggestions. Try Search or enter the address manually.'
      try {
        const params = new URLSearchParams({ q: query.trim() })
        const response = await fetch('/api/geocode/photon?' + params, { signal })
        if (!response.ok) throw new Error('Suggestions unavailable')
        places = (await response.json()).results
      } catch {
        guidance = 'Suggestions are unavailable. Try Search or enter the address manually.'
      }
      if (signal.aborted) return
      setActive(-1)
      setResults(places)
      setMessage(places.length ? '' : guidance)
    }, 300)
    return () => { clearTimeout(timer); controller.abort() }
  }, [term, query, suggest])

  function choose(place: Place) {
    dismiss()
    const area = input.current?.form?.elements.namedItem('area')
    if (area instanceof HTMLInputElement && !area.value.trim()) {
      area.value = (place.city || place.label).slice(0, area.maxLength)
    }
    onPick({ lat: place.lat, lng: place.lng, label: place.label, recenter: true })
  }

  async function search(form: HTMLFormElement | null) {
    if (pending.current || term.length < 2) return
    const controller = new AbortController()
    pending.current = controller
    setActive(-1)
    setSuggest(false)
    setSearching(true)
    setResults([])
    setMessage('')
    try {
      const city = String(form ? new FormData(form).get('area') ?? '' : '').trim()
      const address = query.trim()
      let places = await geocode(address, city, controller.signal)
      if (!places.length) {
        const simplified = address.replace(/\([^)]*\)/g, ' ')
          .replace(/^\s*(?:(?:no\.?|number|house|plot|block|building|flat)\s*)?#?\s*\d+[a-z]?(?:\s*[-/]\s*\d+[a-z]?)?\b[\s,.:;-]*/i, '')
          .replace(/\s+/g, ' ').trim()
        if (simplified.length >= 2 && simplified !== address) {
          places = await geocode(simplified, city, controller.signal)
        }
      }
      if (controller.signal.aborted) return
      setResults(places)
      setMessage(places.length ? '' : 'No matches found. Try a landmark + city or enter the address manually.')
    } catch {
      if (!controller.signal.aborted) setMessage('Search is busy — tap the map or enter the address manually.')
    } finally {
      pending.current = null
      setSearching(false)
    }
  }
  return <div ref={container} className="min-w-0 sm:col-span-2" onKeyDown={event => {
    if (event.key !== 'Escape' || (!results.length && !message && !searching && !suggest)) return
    event.preventDefault()
    dismiss()
    input.current?.focus({ preventScroll: true })
  }}>
    <label className={field} htmlFor="place-search">Search for a place or address</label>
    <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
      <input ref={input} id="place-search" type="search" autoComplete="off" maxLength={160} readOnly={searching}
        role="combobox" aria-autocomplete="list" aria-expanded={results.length > 0}
        aria-controls={results.length ? 'address-options' : undefined}
        aria-activedescendant={results[active] ? 'address-option-' + active : undefined}
        className={control} placeholder="Place, street or city" value={query}
        onChange={event => {
          setActive(-1)
          setQuery(event.target.value)
          setSuggest(true)
          setResults([])
          setMessage('')
        }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) return
          if (results.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault()
            setActive(index => event.key === 'ArrowDown'
              ? (index + 1) % results.length
              : index <= 0 ? results.length - 1 : index - 1)
          } else if (event.key === 'Enter') {
            event.preventDefault()
            if (results[active]) choose(results[active])
            else void search(event.currentTarget.form)
          }
        }} />
      <button type="button" className={secondary} disabled={searching || term.length < 2} onClick={event => void search(event.currentTarget.form)}>
        {searching ? 'Searching…' : 'Search'}
      </button>
    </div>
    <p role="status" className="mt-2 text-sm text-muted empty:mt-0">{message}</p>
    <p role="status" className="sr-only">{results.length > 0 && `${results.length} search results available`}</p>
    {!searching && results.length > 0 && <ul id="address-options" role="listbox" aria-label="Address results"
      className="mt-2 max-h-60 overflow-y-auto overscroll-contain divide-y divide-line rounded-lg border border-input-edge bg-panel">
      {results.map((item, index) => <li key={index} id={'address-option-' + index} role="option"
        aria-selected={index === active} onMouseDown={event => event.preventDefault()} onClick={() => choose(item)}
        className="flex min-h-11 cursor-pointer items-center px-3 py-2 text-sm wrap-anywhere hover:bg-button-hover aria-selected:bg-active aria-selected:text-gold">{item.label}</li>)}
    </ul>}
    {term && <button type="button" className="block min-h-11 w-full py-2 text-left text-sm text-gold underline sm:w-auto" onClick={() => onManual(query.trim())}>
      Can't find your address? Enter it manually
    </button>}
    <a className="text-xs text-muted underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
  </div>
}

export function CommunityMap() {
  const placeForm = useRef<HTMLFormElement>(null)
  const [placeType, setPlaceType] = useState<SpotType>(spotKeys[0])
  const [editing, setEditing] = useState<Spot | null>(null)
  const [reporting, setReporting] = useState(false)
  const [spots, setSpots] = useState<Spot[] | null>(null)
  const [filter, setFilter] = useState<SpotType | 'all'>('all')
  const visibleSpots = useMemo(() => !spots || filter === 'all' ? spots : spots.filter(spot => spot.type === filter), [spots, filter])
  const [loadFailed, setLoadFailed] = useState(false)
  const isEmpty = !loadFailed && spots?.length === 0
  const [coords, setCoords] = useState<Coordinates | null>(null)
  const [manual, setManual] = useState<Address | null>(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (loadFailed) return
    const controller = new AbortController()
    async function loadSpots() {
      try {
        const response = await fetch('/api/spots', { cache: 'no-store', signal: controller.signal })
        if (!response.ok) throw new Error('Spots unavailable')
        const data = await response.json()
        if (!Array.isArray(data)) throw new Error('Invalid spots response')
        setSpots(data)
      } catch {
        if (!controller.signal.aborted) setLoadFailed(true)
      }
    }
    void loadSpots()
    return () => controller.abort()
  }, [loadFailed])

  const pickLocation = useCallback((point: Coordinates) => {
    setCoords(point)
    setError('')
    setStatus('')
  }, [])

  const suggestEdit = useCallback((spot: Spot) => {
    const form = placeForm.current
    if (!form || busy) return
    for (const [key, value] of Object.entries({ name: spot.name, area: spot.area, time: spot.start_time })) {
      const input = form.elements.namedItem(key)
      if (input instanceof HTMLInputElement) input.value = value ?? ''
    }
    setManual(parseAddress(spot) ?? (spot.address_text ? {
      street: spot.address_text, city: spot.area || '', state: '', country: 'Nigeria', postal_code: '', bus_stop: '',
    } : null))
    setCoords(spot.lat != null && spot.lng != null ? { lat: spot.lat, lng: spot.lng } : null)
    setError('')
    setStatus('')
    setPlaceType(spot.type)
    setEditing(spot)
    form.focus({ preventScroll: true })
    form.scrollIntoView({ block: 'start' })
  }, [busy])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    setStatus(''); setError('')
    const name = sanitizeText(String(values.name ?? ''), 70)
    const address = parseAddress(manual)
    if (manual && !address) { setError('Enter a street, city, state and country.'); return }
    const area = sanitizeText(String(values.area ?? '').trim() || address?.city || '', 50)
    if (!name || !area) { setError('Enter a location name and place.'); return }
    if (!values.type) { setError('Choose a place type.'); return }
    if (!address && !coords) {
      setError('Tap the map, choose a search result or enter your address manually.')
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/api/spots', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name, area, type: values.type, start_time: values.time, website: values.website,
          ...(address && { address, address_text: formatAddress(address) }),
          lat: coords?.lat, lng: coords?.lng, editOf: editing ? String(editing.id) : undefined,
        }),
      })
      const data = await response.json()
      if (!response.ok || !data.ok) {
        setError(data.error || 'Couldn’t submit this place. Please try again.')
        return
      }
      form.reset()
      track('map_spot_submitted')
      setEditing(null)
      setCoords(null)
      setStatus("Submitted! We'll review it shortly.")
    } catch {
      setError('Couldn’t submit this place. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return <>
    <Heading eyebrow="NEW YEAR’S EVE" title="Crossover Map" description="Where are you heading on New Year's Eve? Check the map and save the details here." icon={<MapPin size={17} />} />
    <div className="mb-3 sm:max-w-xs">
      <SelectField label="Filter by place type" options={['all', ...spotKeys] as const} value={filter}
        onChange={setFilter} display={type => type === 'all' ? 'All' : spotTypes[type]} />
    </div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]">
      <MapCanvas spots={visibleSpots} coords={coords} onPick={pickLocation} onEdit={suggestEdit} />
      <section className={`${surface} lg:min-h-[220px] lg:max-h-[480px] lg:overflow-y-auto`}>
        {!isEmpty && <h2 className="font-display text-xl font-bold">Places to go</h2>}
        {loadFailed ? <div role="alert" className="mt-2 text-sm">
          Couldn’t load places. <button className="text-gold underline" onClick={() => setLoadFailed(false)}>Try again</button>
        </div> : !spots ? <ListSkeleton />
          : isEmpty ? <div className="flex h-full flex-col items-center justify-center py-3 text-center">
            <MapPin aria-hidden="true" className="mb-3 size-10 rounded-full bg-gold/10 p-2 text-gold" />
            <h2 className="font-display text-2xl font-bold">No crossover spots yet</h2>
            <p className="mt-2 max-w-[36ch] text-sm leading-relaxed text-muted">
              Know a real church crossover, fireworks spot, or party? Add it below — we review and approve real spots.
            </p>
            <a className={`${primary} mt-5`} href="#submit-place">Add a spot <ArrowRight size={16} className="rotate-90" aria-hidden="true" /></a>
          </div>
          : <>
            {visibleSpots?.length === 0 && <p role="status" className="mt-2 text-sm text-muted">No places match this filter yet.</p>}
            <ul className="divide-y divide-line">{spots.map(spot => <SpotRow key={spot.id} spot={spot} hidden={filter !== 'all' && spot.type !== filter} />)}</ul>
          </>}
      </section>
    </div>
    <form ref={placeForm} id="submit-place" onReset={() => { setPlaceType(spotKeys[0]); setManual(null) }} tabIndex={-1} onSubmit={submit} className={`${surface} mt-5 scroll-mt-4 ${isEmpty ? 'ring-1 ring-gold/60' : ''}`}>
      <input hidden name="website" tabIndex={-1} autoComplete="off" />
      <h2 className={`font-display text-2xl font-bold ${isEmpty ? 'text-gold' : ''}`}>Submit a place</h2>
      {editing ? <div className="mt-1 text-sm text-muted">
        <p>Suggested changes stay pending until we approve them. The current listing stays visible.</p>
        <button type="button" className="mr-5 min-h-11 text-gold underline" disabled={busy} onClick={() => setReporting(true)}>Report this spot</button>
        <button type="button" className="min-h-11 underline" disabled={busy} onClick={() => {
          placeForm.current?.reset()
          setCoords(null)
          setEditing(null)
          setError('')
        }}>Cancel edit</button>
      </div> : <p className="mt-1 text-sm text-muted">Search, tap the map or enter an address manually. We review each place before it appears on the map.</p>}
      <fieldset disabled={busy} className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        <label className={field}>Event or location name<input className={control} required name="name" maxLength={70} /></label>
        <label className={field}>{manual ? 'Area (optional)' : 'Place or city'}<input className={control} required={!manual} name="area" maxLength={50} /></label>
        <SelectField label="Type" name="type" required options={spotKeys} value={placeType}
          display={type => spotTypes[type]} onChange={setPlaceType} />
        <label className={field}>Local start time<input className={control} type="time" required name="time" /></label>
        {manual === null ? <AddressSearch key={coords ? `${coords.lat},${coords.lng}` : 'empty'} onPick={pickLocation}
          onManual={street => {
            const area = placeForm.current?.elements.namedItem('area')
            setManual({ street, city: area instanceof HTMLInputElement ? area.value : '', state: '', country: 'Nigeria', postal_code: '', bus_stop: '' })
            setCoords(null)
            setError('')
          }} /> : <div className="min-w-0 sm:col-span-2">
          <p role="status" className="mb-3 text-sm text-muted">Enter the full address. No map pin needed.</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {addressKeys.map(key => {
              const optional = key === 'postal_code' || key === 'bus_stop'
              return <label className={field} key={key}>{addressLabels[key]}{optional && ' (optional)'}
                <input className={control} required={!optional} maxLength={160} name={key} value={manual[key]}
                  onChange={event => setManual({ ...manual, [key]: event.target.value })} />
              </label>
            })}
          </div>
          <button type="button" className="min-h-11 text-sm text-gold underline" onClick={() => { setManual(null); setError('') }}>Back to address search</button>
        </div>}
        <p aria-live="polite" className="min-w-0 text-sm wrap-anywhere text-muted empty:-mt-3 sm:col-span-2">
          {coords && `Selected location: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}${coords.label ? ' · ' + coords.label : ''}`}
        </p>
      </fieldset>
      <button disabled={busy} className={`${primary} mt-4`}>{busy ? 'Submitting…' : 'Submit for review'}</button>
      {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
      <p role="status" className="mt-3 text-sm text-gold empty:mt-0">{status}</p>
    </form>
    {editing && reporting && <ReportDialog target="spot" id={String(editing.id)} onClose={() => setReporting(false)} />}
  </>
}

const devOrigin = 'https://oya27.vercel.app'
const apiExamples = [
  { path: '/api/countdown', details: 'Returns { serverTime, target, secondsLeft }', query: '' },
  { path: '/api/og/wish', details: 'Query parameters: from, to, text, template', query: '?from=Tobi&to=Amina&text=Happy%20New%20Year%202027&template=gold' },
  { path: '/api/og/wrapped', details: 'Query parameters: title, word, win, survived, song, energy', query: '?title=My%202026%20Wrapped&word=Growth&win=My%20first%20flat&survived=Work&song=Essence&energy=Peace' },
]

function DevCopyButton({ value, label, className }: { value: string; label: string; className: string }) {
  const [feedback, setFeedback] = useState('')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => {
    setFeedback('')
    return () => window.clearTimeout(timer.current)
  }, [value])
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback('Copied!')
    } catch {
      setFeedback('Copy manually')
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setFeedback(''), 1800)
  }
  return <button type="button" className={className} onClick={copy}>
    <Copy size={16} /><span aria-live="polite">{feedback || label}</span>
  </button>
}

export function Dev() {
  const [name, setName] = useState('Oya27')
  const [preview, setPreview] = useState<'loading' | 'ready' | 'error'>('loading')
  const [previewMessage, setPreviewMessage] = useState('')
  const [canWatch, setCanWatch] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const widget = useRef<HTMLScriptElement | null>(null)
  const label = name.trim() || 'Oya27'
  const escaped = label.replace(/[&"<>]/g, character => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[character] ?? character)
  const snippet = `<script src="${devOrigin}/widget.js" data-name="${escaped}" defer></script>`

  useEffect(() => {
    const slot = container.current
    if (!slot) return
    const script = document.createElement('script')
    script.src = '/widget.js'
    script.addEventListener('oya27:celebration-end', event => {
      event.preventDefault()
      setCanWatch(true)
    })
    script.onload = () => setPreview('ready')
    script.onerror = () => setPreview('error')
    widget.current = script
    slot.append(script)
    return () => {
      script.onload = script.onerror = null
      widget.current = null
      slot.replaceChildren()
    }
  }, [])

  useEffect(() => {
    if (!widget.current) return
    widget.current.dataset.name = label
    widget.current.dispatchEvent(new Event('oya27:label'))
  }, [label])
  return <>
    <Heading eyebrow="FOR DEVELOPERS" title="Embed the countdown." description="Copy the code below and paste it into your website where you want the countdown." icon={<CodeXml size={17} />} />
    <div className={pair}>
      <section className={surface}>
        <h2 className="font-display text-2xl font-bold">Your embed snippet</h2>
        <label className={`${field} mt-3`}>Widget label<input maxLength={48} value={name} onChange={event => setName(event.target.value)} className={control} /></label>
        <textarea aria-label="Embed code" readOnly rows={4} value={snippet} onClick={event => event.currentTarget.select()} className={`${control} mt-4 max-h-72 min-h-40 field-sizing-content resize-y font-mono wrap-anywhere sm:min-h-28`} />
        <DevCopyButton className={`${primary} mt-3`} value={snippet} label="Copy snippet" />
        <p className="mt-4 text-sm text-muted">Paste it where you want the widget to appear.</p>
      </section>
      <section className={surface}>
        <h2 className="font-display text-2xl font-bold">Widget preview</h2>
        <div className="relative mt-3 min-h-32">
          {preview === 'loading' && <div role="status" className="absolute inset-0 max-w-[420px]">
            <span className="sr-only">Loading widget preview</span>
            <Skeleton className="h-full" />
          </div>}
          <div ref={container} />
        </div>
        {preview === 'error' && <p role="alert" className="text-sm text-muted">Couldn’t load the widget. Please refresh the page.</p>}
        <button type="button" disabled={preview !== 'ready'} className={`${secondary} mt-4`} onClick={() => {
          widget.current?.dispatchEvent(new Event('oya27:celebrate'))
          setPreviewMessage(window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'Celebration preview played (reduced motion).'
            : 'Celebration preview played.')
        }}><Play size={16} aria-hidden="true" /> Test celebration</button>
        <p className="mt-2 text-sm text-muted empty:mt-0" role="status">{previewMessage}</p>
        {canWatch && <CelebrationVideo />}
        <a className="mt-3 flex min-h-11 items-center gap-2 text-sm font-semibold text-gold" href="/api/countdown" target="_blank" rel="noreferrer">View countdown API <ArrowUpRight size={16} /></a>
      </section>
    </div>
    <section className={`${surface} mt-5`}>
      <h2 className="font-display text-2xl font-bold">API</h2>
      <div className="divide-y divide-line">
        {apiExamples.map(({ path, details, query }) => {
          const url = path.startsWith('/api/og/') ? versionImage(devOrigin + path + query) : devOrigin + path + query
          return <div key={path} className="flex flex-col items-start gap-3 py-4 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 max-w-full text-sm wrap-anywhere">
              <code className="font-semibold text-gold">GET {path}</code>
              <p className="mt-1 text-muted">{details}</p>
              <a href={url} className="mt-1 block text-sm text-muted underline" target="_blank" rel="noreferrer">{url}</a>
            </div>
            <DevCopyButton className={`${secondary} shrink-0`} value={url} label="Copy URL" />
          </div>
        })}
      </div>
    </section>
  </>
}
