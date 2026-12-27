(() => {
  'use strict'
  const script = document.currentScript
  if (!script?.isConnected) return
  const origin = new URL(script.src || location.href).origin
  const host = document.createElement('div')
  function mount() {
    const slot = document.getElementById('oya27-widget')
    if (slot) slot.append(host)
    else if (document.head.contains(script)) document.body.append(host)
    else script.after(host)
  }
  let waitingForBody = !document.body
  if (waitingForBody) {
    document.addEventListener('DOMContentLoaded', () => {
      waitingForBody = false
      mount()
      refresh()
    }, { once: true })
  } else mount()

  const root = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = `
    :host { all:initial; display:block; width:100%; max-width:420px; container-type:inline-size }
    section { position:relative; overflow:hidden; text-align:center; background:#09090b;
      color:#fafafa; border:1px solid #ffffff26; border-radius:18px; padding:4%;
      font:600 13px/1.4 "Space Grotesk",system-ui,sans-serif; direction:ltr }
    header { color:#dfdce4; overflow-wrap:anywhere; letter-spacing:.04em }
    .time { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:2%; margin:14px 0 10px }
    .unit { padding:12px 0; border-radius:10px; background:#ffffff08; border:1px solid #ffffff1a;
      font-size:9px; font-size:clamp(8px,2.6cqw,11px); letter-spacing:.04em; color:#cecbd4 }
    b { display:block; font-size:24px; font-size:clamp(20px,9cqw,38px); line-height:1.2;
      font-variant-numeric:tabular-nums; letter-spacing:-.04em; margin-bottom:5px; color:#F5C542 }
    strong { display:block; padding:24px 0; color:#F5C542; font-size:clamp(20px,7cqw,29px) }
    [hidden] { display:none }
    a { color:#F5C542; display:inline-block; padding:5px 8px; text-decoration:none }
    a:hover { text-decoration:underline }
    canvas { position:absolute; inset:0; width:100%; height:100%; pointer-events:none }
    @container (max-width:240px) { .time { grid-template-columns:repeat(2,minmax(0,1fr)); gap:5px } }
  `
  const section = document.createElement('section')
  const label = document.createElement('header')
  function updateLabel() {
    label.textContent = (script.dataset.name?.trim() || 'Oya27') + ' · UTC+1'
  }
  updateLabel()
  script.addEventListener('oya27:label', updateLabel)
  script.addEventListener('oya27:celebrate', celebrate)
  const clock = document.createElement('div')
  clock.className = 'time'
  clock.setAttribute('role', 'timer')
  clock.setAttribute('aria-label', 'Time until 2027')
  const numbers = ['DAYS', 'HOURS', 'MINUTES', 'SECONDS'].map(unit => {
    const box = document.createElement('div')
    box.className = 'unit'
    const number = document.createElement('b')
    box.append(number, unit)
    clock.append(box)
    return number
  })
  const greeting = document.createElement('strong')
  greeting.hidden = true
  greeting.setAttribute('role', 'status')
  const link = document.createElement('a')
  link.href = origin + '/'
  link.textContent = 'Oya27 ↗'
  section.append(label, clock, greeting, link)
  root.append(style, section)

  function celebrate() {
    if (section.querySelector('canvas') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width = section.clientWidth
    const h = canvas.height = section.clientHeight
    section.append(canvas)
    const particles = Array.from({ length: 72 }, (_, i) => ({
      vx: (Math.random() - .5) * w, vy: -(1 + Math.random()) * h,
      delay: (i % 3) * .42, color: ['#F5C542', '#cfadff', '#fff3da', '#f390c8'][i % 4],
    }))
    const start = performance.now()
    function frame(now) {
      const elapsed = (now - start) / 1000
      if (!host.isConnected || elapsed > 3) return canvas.remove()
      ctx.clearRect(0, 0, w, h)
      for (const p of particles) {
        const t = elapsed - p.delay
        if (t < 0) continue
        ctx.fillStyle = p.color
        ctx.fillRect(w / 2 + p.vx * t, h * (.83 + t * t) + p.vy * t, 5, 8 * Math.cos(t * 10))
      }
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }

  let target = Date.parse('2027-01-01T00:00:00+01:00')
  let offset = 0
  let synced = false
  let finished = false
  const timer = setInterval(refresh, 1000)
  function refresh() {
    if (waitingForBody) return
    if (!host.isConnected || finished) return clearInterval(timer)
    const left = Math.max(0, Math.ceil((target - Date.now() - offset) / 1000))
    if (left === 0 && synced) {
      finished = true
      clearInterval(timer)
      clock.hidden = true
      greeting.hidden = false
      greeting.textContent = 'HAPPY NEW YEAR 2027'
      celebrate()
      return
    }
    const units = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60]
    numbers.forEach((node, i) => { node.textContent = String(units[i]).padStart(2, '0') })
  }
  window.Oya27Widget = { refresh }
  refresh()

  // Sync once. Keep ticking from the local clock if the endpoint is unavailable.
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 5000)
  const start = Date.now()
  fetch(origin + '/api/countdown', { cache: 'no-store', signal: controller.signal })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      const remote = Date.parse(data?.serverTime)
      const end = Date.parse(data?.target)
      if (Number.isFinite(remote)) offset = remote - (start + Date.now()) / 2
      if (Number.isFinite(end)) target = end
    })
    .catch(() => {})
    .finally(() => {
      clearTimeout(timeout)
      synced = true
      refresh()
    })
})()
