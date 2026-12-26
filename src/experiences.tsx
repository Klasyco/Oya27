import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, CodeXml, Copy, Gift, MapPin, MessageCircle, Sparkles } from 'lucide-react'
import type { Map as LeafletMap } from 'leaflet'
import Countdown from '../components/Countdown'
import { celebrate } from '../components/Fireworks'
import ShareButtons, { CardPreview } from '../components/ShareButtons'
import { palettes, parseCard, type Card } from '../lib/cards'
import { sanitizeText } from '../lib/sanitize'
import { wishes, spotTypes, categories, samplePosts, type Post, type Category, type SpotType } from '../lib/demo'

const surface = 'min-w-0 rounded-2xl border border-[#3d2e4c] bg-panel p-4 sm:p-6'
const control = 'mt-1.5 min-h-11 w-full rounded-lg border border-[#574568] bg-[#110d19] px-3 py-2 text-sm text-white placeholder:text-[#b1a3bd]'
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gold px-4 text-sm font-bold text-[#261806] hover:bg-[#ffe2a4] disabled:opacity-65'
const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#5f4a71] bg-[#22192d] px-4 text-sm font-semibold text-white hover:bg-[#392647]'
const pair = 'grid items-start gap-5 lg:grid-cols-2'
const field = 'block min-w-0 text-sm font-semibold text-[#f1e5f8]'

function Heading({ eyebrow, title, description, icon }: { eyebrow: string; title: string; description: string; icon: ReactNode }) {
  return <div className="relative isolate mb-6 overflow-hidden rounded-[22px] border border-[#493358] bg-[radial-gradient(ellipse_at_top_right,#492663,transparent_60%),linear-gradient(120deg,#23172d,#17101f)] p-5 sm:p-8">
    <a href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-gold"><ArrowLeft size={16} /> Back to countdown</a>
    <div className="mt-2 flex items-center gap-2 text-[12px] font-bold tracking-[0.19em] text-gold">{icon} {eyebrow}</div>
    <h1 className="mt-2 font-display text-[clamp(2.5rem,7vw,4.4rem)] leading-none font-bold tracking-[-0.065em]">{title}</h1>
    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#e1d1ec] sm:text-base">{description}</p>
  </div>
}

function SelectField({ label, name, options }: { label: string; name: string; options: readonly string[] }) {
  return <label className={field}>{label}<select name={name} className={control}>{options.map(option => <option key={option}>{option}</option>)}</select></label>
}

function Result({ card, live, fallback }: { card: Card | null; live: boolean; fallback: Card }) {
  return <section className={`${surface} bg-[radial-gradient(ellipse_at_top,#2c1c41,transparent_70%),linear-gradient(#17121f,#17121f)]`}>
    <p className="mb-4 text-center text-sm font-semibold text-muted">{card ? 'Your card is ready' : 'Sample card · your preview appears here'}</p>
    <CardPreview card={card ?? fallback} />
    {card && <ShareButtons key={JSON.stringify(card)} card={card} live={live} />}
  </section>
}

function useSharedCard(kind: Card['kind']) {
  const [card, setCard] = useState<Card | null>(null)
  useEffect(() => { setCard(parseCard(kind, new URLSearchParams(window.location.search))) }, [kind])
  return [card, setCard] as const
}

export function Wish({ live }: { live: boolean }) {
  const [card, setCard] = useSharedCard('wish')
  const [theme, setTheme] = useState<Card['theme']>('gold')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const lastWish = useRef('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const from = sanitizeText(String(form.get('from') ?? ''), 36)
    const to = sanitizeText(String(form.get('to') ?? ''), 36)
    if (!from || !to) { setError('Enter both names to make your wish.'); return }
    setError('')
    setBusy(true)
    const options = wishes[String(form.get('tone'))] ?? wishes.Sweet
    const available = options.filter(option => option !== lastWish.current)
    const text = available[Math.floor(Math.random() * available.length)]
    lastWish.current = text
    const relationship = String(form.get('relationship'))
    const closings: Record<string, string> = { Friend: 'So glad we get another year of friendship.', Mum: 'Thank you for always showing up for me.', Dad: 'Thank you for always having my back.', Boss: 'Thank you for your guidance this year.', 'Babe / Boyfriend': 'Here’s to another year of us.', Sibling: 'Here’s to more memories together.' }
    window.requestAnimationFrame(() => { setCard({ kind: 'wish', from, title: `To ${to}`, text: `${text} ${closings[relationship] ?? ''}`, theme }); setBusy(false); celebrate() })
  }
  return <>
    <Heading eyebrow="A LITTLE MIDNIGHT MAGIC" title="Wish Generator" description="Make a personalized New Year card for someone who made your 2026 a little brighter." icon={<Gift size={17} />} />
    <div className={pair}>
      <form className={surface} onSubmit={submit}>
        <h2 className="mb-4 font-display text-2xl font-bold">Make it personal.</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={field}>Your name<input required name="from" maxLength={36} className={control} placeholder="e.g. Tobi" /></label>
          <label className={field}>Recipient’s name<input required name="to" maxLength={36} className={control} placeholder="e.g. Amina" /></label>
          <SelectField label="Relationship" name="relationship" options={['Friend', 'Mum', 'Dad', 'Boss', 'Babe / Boyfriend', 'Sibling']} />
          <SelectField label="Tone" name="tone" options={Object.keys(wishes)} />
        </div>
        <fieldset className="mt-5"><legend className={field}>Card template</legend><div className="mt-2 flex flex-wrap gap-2">
          {(Object.keys(palettes) as Card['theme'][]).map(key => <button key={key} type="button" aria-pressed={theme === key} onClick={() => setTheme(key)} className={`${secondary} ${theme === key ? 'ring-2 ring-gold' : ''}`}><span className="size-2.5 rounded-full" style={{ background: palettes[key].accent }} /> {palettes[key].label}</button>)}
        </div></fieldset>
        {error && <p role="alert" className="mt-3 text-sm text-[#ffb2bd]">{error}</p>}
        <button className={`${primary} mt-6`} disabled={busy}><Sparkles size={17} /> {busy ? 'Creating…' : 'Generate my wish'}</button>
      </form>
      <Result live={live} card={card} fallback={{ kind: 'wish', title: 'To Amina', from: 'Tobi', theme, text: wishes.Sweet[0] }} />
    </div>
  </>
}

const questions = [
  { prompt: 'One word for 2026?', placeholder: 'e.g. Transformative' },
  { prompt: 'What was your biggest win?', placeholder: 'e.g. I finally moved into my own place' },
  { prompt: 'What did you make it through?', options: ['A setback', 'A big change', 'Heartbreak', 'School', 'Work', 'All of the above'] },
  { prompt: 'What song was on repeat?', placeholder: 'e.g. a song you loved' },
  { prompt: 'What’s your 2027 energy?', options: ['Rest', 'Focus', 'Money', 'Peace', 'Confidence'] },
]
const titles: Record<string, string> = { 'A setback': 'Still Standing', 'A big change': 'Ready for What’s Next', Heartbreak: 'Back on My Feet', School: 'Grade-A Survivor', Work: 'Out of Office, In My Era', 'All of the above': 'Plot Twist Champion' }

export function Wrapped({ live }: { live: boolean }) {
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
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!sanitizeText(answers[step], step === 0 ? 25 : 75)) { setError('Add an answer to continue.'); return }
    if (step < questions.length - 1) { move(step + 1); return }
    setBusy(true)
    const [word, win, survived, song, energy] = answers.map((answer, index) => sanitizeText(answer, index === 0 ? 25 : 75))
    window.requestAnimationFrame(() => {
      setCard({ kind: 'wrapped', from: '', title: titles[survived] ?? 'Ready for What’s Next', theme: 'purple', text: `My 2026 in a word: ${word}\nBiggest win: ${win}\nI survived: ${survived}\nOn repeat: ${song}\n2027 energy: ${energy}` })
      setBusy(false)
      celebrate()
    })
  }
  return <>
    <Heading eyebrow="YOUR YEAR, YOUR STORY" title="2026 Wrapped" description="Five questions turn your wins, plot twists, and soundtrack into a shareable story." icon={<Sparkles size={17} />} />
    <div className={pair}>
      <form className={surface} onSubmit={submit}>
        <label htmlFor="wrapped-progress" className="text-sm font-semibold text-gold">Question {step + 1} of {questions.length}</label>
        <progress id="wrapped-progress" className="mt-2 block h-2 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-[#32253f] [&::-webkit-progress-value]:bg-gold [&::-moz-progress-bar]:bg-gold" max={questions.length} value={step + 1} />
        <h2 tabIndex={-1} ref={focus} id="question" className="mt-5 font-display text-2xl font-bold">{question.prompt}</h2>
        {question.options ? <div className="mt-3 flex flex-wrap gap-2" role="group" aria-labelledby="question">{question.options.map(choice => <button type="button" aria-pressed={answers[step] === choice} key={choice} className={`${secondary} ${answers[step] === choice ? 'ring-2 ring-gold' : ''}`} onClick={() => update(choice)}>{choice}</button>)}</div> : <input key={step} aria-labelledby="question" className={`${control} mt-3`} value={answers[step]} onChange={event => update(event.target.value)} maxLength={step === 0 ? 25 : 75} placeholder={question.placeholder} />}
        {error && <p role="alert" className="mt-3 text-sm text-[#ffb2bd]">{error}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {step > 0 && <button className={secondary} type="button" onClick={() => move(step - 1)}><ArrowLeft size={16} /> Back</button>}
          <button className={primary} disabled={busy}>{busy ? 'Wrapping…' : step === 4 ? 'Make my Wrapped' : 'Next question'} <ArrowRight size={16} /></button>
          {card && <button type="button" className={secondary} onClick={() => { window.history.replaceState(window.history.state, '', window.location.pathname); setCard(null); setAnswers(['', '', '', '', '']); move(0) }}>Start over</button>}
        </div>
      </form>
      <Result live={live} card={card} fallback={{ kind: 'wrapped', from: '', title: 'Plot Twist Champion', theme: 'purple', text: 'My 2026 in a word: Growth\nBiggest win: Showing up for myself\nI survived: All of the above\nOn repeat: Essence\n2027 energy: Peace' }} />
    </div>
  </>
}

function readWallPosts(): Post[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('oya27-wall') ?? 'null')
    if (!Array.isArray(value)) return []
    return value.slice(0, 100).flatMap((entry): Post[] => {
      if (typeof entry !== 'object' || entry === null) return []
      const post = entry as Record<string, unknown>
      if (typeof post.id !== 'string' || typeof post.text !== 'string' || !categories.includes(post.category as Category)) return []
      const id = sanitizeText(post.id, 64)
      const text = sanitizeText(post.text, 240)
      return id && text ? [{ id, text, category: post.category as Category, local: true }] : []
    })
  } catch {
    return []
  }
}

function readSuggestions() {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('oya27-suggestions') ?? 'null')
    if (!Array.isArray(value)) return []
    return value.slice(0, 50).flatMap((entry) => {
      if (typeof entry !== 'object' || entry === null) return []
      const suggestion = entry as Record<string, unknown>
      if (typeof suggestion.name !== 'string' || typeof suggestion.area !== 'string' || typeof suggestion.type !== 'string' || typeof suggestion.time !== 'string') return []
      if (!(spotTypes as readonly string[]).includes(suggestion.type) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(suggestion.time)) return []
      const name = sanitizeText(suggestion.name, 70)
      const area = sanitizeText(suggestion.area, 50)
      return name && area ? [{ name, area, type: suggestion.type as SpotType, time: suggestion.time }] : []
    })
  } catch {
    return []
  }
}

function writeLocal(key: string, value: unknown) { localStorage.setItem(`oya27-${key}`, JSON.stringify(value)) }

export function Wall() {
  const [posts, setPosts] = useState<Post[]>([])
  const [category, setCategory] = useState<Category>('Drop')
  const [filter, setFilter] = useState<Category | 'All'>('All')
  const [text, setText] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const last = useRef(0)
  useEffect(() => { setPosts(readWallPosts()) }, [])
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setStatus('')
    const content = sanitizeText(text, 240)
    if (!content) { setError('Write something before posting.'); return }
    if (/(?:\+?\d[\s().-]*){7,}|\b[^\s@]+@[^\s@]+\.[a-z]{2,}\b|https?:\/\//i.test(content)) { setError('Please remove phone numbers, emails, and links to keep the wall anonymous.'); return }
    if (Date.now() - last.current < 2000) { setError('Give it a moment before posting again.'); return }
    setBusy(true)
    requestAnimationFrame(() => {
      try {
        const id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
        const updated = [{ id, category, text: content, local: true }, ...readWallPosts()].slice(0, 100)
        writeLocal('wall', updated); setPosts(updated); setText(''); setFilter('All'); setStatus('Your anonymous post was saved in this browser.'); last.current = Date.now(); celebrate()
      } catch { setError('Couldn’t save to this browser. Your draft is still here.') }
      finally { setBusy(false) }
    })
  }
  const visible = [...posts, ...samplePosts].filter(post => filter === 'All' || filter === post.category)
  const colors = { Confess: '#f4aac9', Forgive: '#d7afff', Drop: '#f5cb73' }
  return <>
    <Heading eyebrow="THE ANONYMOUS WALL" title="Leave it in 2026." description="Say the thing. Forgive the thing. Drop the thing. Start the new year a little lighter." icon={<MessageCircle size={17} />} />
    <form onSubmit={submit} className={surface}>
      <label className={field}>What are you leaving behind?<textarea className={`${control} block min-h-24 resize-y`} value={text} maxLength={240} onChange={event => setText(event.target.value)} placeholder="I’m leaving behind…" /></label>
      <div className="mt-1 flex flex-wrap justify-between gap-2 text-sm text-muted"><span>Prototype: posts stay in this browser. Please don’t include personal details.</span><span>{text.length}/240</span></div>
      <fieldset className="mt-4"><legend className={field}>Category</legend><div className="mt-2 flex flex-wrap gap-2">{categories.map(item => <button key={item} type="button" aria-pressed={category === item} className={`${secondary} ${category === item ? 'ring-2 ring-gold' : ''}`} onClick={() => setCategory(item)}>{item}</button>)}</div></fieldset>
      <button className={`${primary} mt-5`} disabled={busy}>{busy ? 'Posting…' : 'Post anonymously'} <ArrowRight size={16} /></button>
      {error && <p role="alert" className="mt-3 text-sm text-[#ffb2bd]">{error}</p>}
      {status && <p role="status" className="mt-3 text-sm text-gold">{status}</p>}
    </form>
    <div className="mt-7 mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-display text-2xl font-bold">On the wall <span className="text-sm text-muted">({visible.length})</span></h2>
      <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">{(['All', ...categories] as const).map(item => <button key={item} type="button" aria-pressed={filter === item} className={`${secondary} ${filter === item ? 'ring-2 ring-gold' : ''}`} onClick={() => setFilter(item)}>{item}</button>)}</div>
    </div>
    <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">{visible.map(post => <article key={post.id} className={`${surface} mb-4 break-inside-avoid`}>
      <span className="rounded-full border px-2.5 py-1 text-[12px] font-semibold" style={{ color: colors[post.category], borderColor: `${colors[post.category]}66` }}>{post.category}</span>
      <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{post.text}</p>
      <p className="mt-3 text-sm text-muted">{post.local ? 'Anonymous · saved here' : 'Anonymous · sample post'}</p>
    </article>)}</div>
  </>
}

function MapCanvas() {
  const node = useRef<HTMLDivElement>(null)
  const map = useRef<LeafletMap | null>(null)
  const [tilesFailed, setTilesFailed] = useState(false)
  useEffect(() => {
    let alive = true
    void import('leaflet').then(L => {
      if (!alive || !node.current) return
      const instance = L.map(node.current, { scrollWheelZoom: false }).setView([8, 3], 4)
      map.current = instance
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19 }).on('tileerror', () => { if (alive) setTilesFailed(true) }).addTo(instance)
    }).catch(() => { if (alive) setTilesFailed(true) })
    return () => { alive = false; map.current?.remove(); map.current = null }
  }, [])
  return <div>
    <div ref={node} aria-label="Map centered on West Africa" className="isolate h-[340px] overflow-hidden rounded-xl border border-[#52405d] !bg-[#241c35] sm:h-[440px] [&_.leaflet-tile-pane]:brightness-[.79] [&_.leaflet-tile-pane]:saturate-[.68]" />
    {tilesFailed && <p role="status" className="mt-2 text-sm text-gold">Map tiles couldn’t load. Please try again later.</p>}
  </div>
}

export function CommunityMap() {
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    setStatus(''); setError('')
    const name = sanitizeText(String(values.name ?? ''), 70)
    const area = sanitizeText(String(values.area ?? ''), 50)
    const type = String(values.type ?? '')
    const time = String(values.time ?? '')
    if (!name || !area) { setError('Enter a location name and place.'); return }
    if (!(spotTypes as readonly string[]).includes(type)) { setError('Choose a valid location type.'); return }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) { setError('Enter a valid local start time.'); return }
    setBusy(true)
    requestAnimationFrame(() => {
      try {
        const suggestion = { name, area, type: type as SpotType, time }
        writeLocal('suggestions', [suggestion, ...readSuggestions()].slice(0, 50))
        form.reset()
        setStatus('Suggestion saved as a private draft on this device. It is not published.')
      }
      catch { setError('Couldn’t save this suggestion in your browser.') }
      finally { setBusy(false) }
    })
  }
  return <>
    <Heading eyebrow="PLACES & CELEBRATIONS" title="Community Map" description="A shared map for celebrations and community locations around the world." icon={<MapPin size={17} />} />
    <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
      <MapCanvas />
      <section className={`${surface} flex min-h-[220px] flex-col justify-center`}>
        <h2 className="font-display text-xl font-bold">Community locations</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">No locations have been published yet. Additions will appear here after they are reviewed.</p>
      </section>
    </div>
    <form onSubmit={submit} className={`${surface} mt-5`}>
      <h2 className="font-display text-2xl font-bold">Suggest a location</h2><p className="mt-1 text-sm text-muted">Suggestions are private drafts saved only in this browser; they are not published or sent for review.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className={field}>Event or location name<input className={control} required name="name" maxLength={70} /></label>
        <label className={field}>Place or city<input className={control} required name="area" maxLength={50} /></label>
        <SelectField label="Type" name="type" options={spotTypes} />
        <label className={field}>Local start time<input className={control} type="time" required name="time" /></label>
      </div>
      <button disabled={busy} className={`${primary} mt-4`}>{busy ? 'Saving…' : 'Save suggestion'}</button>
      {error && <p role="alert" className="mt-3 text-sm text-[#ffb2bd]">{error}</p>}
      {status && <p role="status" className="mt-3 text-sm text-gold">{status}</p>}
    </form>
  </>
}

export function Dev({ live }: { live: boolean }) {
  const [origin, setOrigin] = useState('https://oya27.vercel.app')
  const [name, setName] = useState('Oya27')
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState(false)
  useEffect(() => { setOrigin(window.location.origin) }, [])
  const escaped = sanitizeText(name, 48).replace(/[&"<>\n\r]/g, character => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;', '\n': ' ', '\r': ' ' })[character] ?? character)
  const snippet = `<script src="${origin}/widget.js" data-name="${escaped || 'Oya27'}" defer></script>`
  return <>
    <Heading eyebrow="FOR DEVELOPERS" title="Embed the countdown." description="Add the Oya27 countdown to any site with one script tag. No account, API key, or dependencies required." icon={<CodeXml size={17} />} />
    <div className={pair}>
      <section className={surface}>
        <h2 className="font-display text-2xl font-bold">Your embed snippet</h2>
        <label className={`${field} mt-3`}>Widget label<input maxLength={48} value={name} onChange={event => setName(event.target.value)} className={control} /></label>
        <textarea aria-label="Embed code" readOnly rows={4} value={snippet} onClick={event => event.currentTarget.select()} className={`${control} mt-4 resize-y font-mono`} />
        <button className={`${primary} mt-3`} onClick={async () => { try { await navigator.clipboard.writeText(snippet); setMessage('Embed code copied.') } catch { setMessage('Select and copy the snippet manually.') } }}><Copy size={16} /> Copy snippet</button>
        {message && <p role="status" className="mt-2 text-sm text-gold">{message}</p>}
        <p className="mt-4 text-sm text-muted">Paste it where you want the widget to appear. Use the URL of your deployed Next.js app when sharing the embed.</p>
      </section>
      <section className={surface}>
        <h2 className="font-display text-2xl font-bold">Widget preview</h2>
        <p className="mt-3 mb-3 text-sm font-semibold text-gold">{sanitizeText(name, 48) || 'Oya27'} · UTC+1</p>
        <Countdown live={live} />
        <button type="button" className={`${secondary} mt-4`} onClick={() => { setPreview(true); celebrate() }}><Sparkles size={16} /> Test celebration</button>
        {preview && <p className="mt-2 text-sm text-muted" role="status">Celebration tested. Motion is disabled if requested by your device.</p>}
        {live && <a className="mt-3 flex min-h-11 items-center gap-2 text-sm font-semibold text-gold" href="/api/countdown" target="_blank" rel="noreferrer">View countdown API <ArrowUpRight size={16} /></a>}
      </section>
    </div>
  </>
}
