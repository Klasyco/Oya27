(() => {
  const script = document.currentScript
  if (!script) return
  const host = document.createElement('div')
  script.after(host)
  const root = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = `
    :host { display:block; max-width:420px; }
    section { position:relative; overflow:hidden; background:linear-gradient(120deg,#21162c,#382355);
      color:#ffe2a1; border:1px solid #76598b; border-radius:14px; padding:16px;
      text-align:center; font:600 14px/1.4 system-ui,sans-serif; }
    output { color:#fff3d4; display:block; font-size:clamp(20px,5vw,36px); font-weight:700; font-variant-numeric:tabular-nums; }
    a { color:#f6daff; display:inline-flex; align-items:center; min-height:44px; }
    i { position:absolute; top:50%; left:50%; width:6px; height:6px; pointer-events:none; }
  `
  const section = document.createElement('section')
  const label = document.createElement('div')
  label.textContent = `${(script.dataset.name || 'Oya27').normalize('NFKC').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 48)} · 2027`
  const output = document.createElement('output')
  output.setAttribute('role', 'timer')
  output.setAttribute('aria-label', 'Time until 2027')
  const link = document.createElement('a')
  link.href = new URL('/', script.src).href
  link.textContent = 'Oya27 ↗'
  section.append(label, output, link)
  root.append(style, section)
  const target = Date.parse('2027-01-01T00:00:00+01:00')
  let offset = 0
  let previous = 0
  function celebrate() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    for (let index = 0; index < 28; index++) {
      const particle = document.createElement('i')
      particle.style.backgroundColor = ['#ffd773', '#d1a4ff', '#a2e8ca'][index % 3]
      section.append(particle)
      particle.animate([
        { transform: 'translate(0,0)', opacity: 1 },
        { transform: `translate(${(Math.random() - .5) * 430}px, ${(Math.random() - .6) * 210}px) rotate(500deg)`, opacity: 0 },
      ], 1000 + Math.random() * 500).finished.then(() => particle.remove(), () => particle.remove())
    }
  }
  function tick() {
    const remaining = Math.max(0, Math.ceil((target - Date.now() - offset) / 1000))
    const units = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60]
    output.textContent = remaining ? units.map((value, index) => `${String(value).padStart(2, '0')}${'dhms'[index]}`).join(' ') : 'Happy New Year!'
    if (previous > 0 && remaining === 0) celebrate()
    previous = remaining
    return remaining
  }
  tick()
  const timer = window.setInterval(() => { if (!host.isConnected || tick() === 0) window.clearInterval(timer) }, 500)
  const start = Date.now()
  fetch(new URL('/api/countdown', script.src), { cache: 'no-store' }).then(res => res.json()).then(({ serverTime }) => {
    const remote = Date.parse(serverTime)
    if (Number.isFinite(remote)) { offset = remote - (Date.now() + start) / 2; tick() }
  }).catch(() => {})
})()
