(() => {
  'use strict'
  const script = document.currentScript
  if (!script?.isConnected) return
  const origin = new URL(script.src || location.href).origin
  // Home has its own synced clock. Share the animation without mounting another timer.
  const effectsOnly = script.hasAttribute('data-effects-only')
  const host = effectsOnly ? script : document.createElement('div')
  script.addEventListener('oya27:celebrate', celebrate)
  if (effectsOnly) return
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
    a { color:#F5C542; display:inline-flex; align-items:center; min-height:44px; padding:0 8px; text-decoration:none }
    a:hover { text-decoration:underline }
    @container (max-width:240px) { .time { grid-template-columns:repeat(2,minmax(0,1fr)); gap:5px } }
  `
  const section = document.createElement('section')
  const label = document.createElement('header')
  function updateLabel() {
    label.textContent = (script.dataset.name?.trim() || 'Oya27') + ' · UTC+1'
  }
  updateLabel()
  script.addEventListener('oya27:label', updateLabel)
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
    if (document.querySelector('[data-oya27-celebration]')) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const canvas = document.createElement('canvas')
    const title = document.createElement('div')
    const fixed = 'all:initial;position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;pointer-events:none;'
    canvas.style.cssText = fixed + 'background:radial-gradient(ellipse at center,#240e38,#070510 75%)'
    canvas.dataset.oya27Celebration = ''
    canvas.setAttribute('aria-hidden', 'true')
    title.style.cssText = fixed + `
      display:grid;place-items:center;text-align:center;box-sizing:border-box;padding:0 4vw;
      color:#ffdf80;font:900 min(9vw,15vh)/1.04 "Space Grotesk",system-ui,sans-serif;
      letter-spacing:-.045em;text-shadow:0 3px 8px #070510,0 0 24px #f5c54299;
      background:radial-gradient(ellipse 56% 32% at center,#070510db 15%,#07051088 58%,transparent)`
    const text = document.createElement('span')
    text.style.cssText = 'all:unset;display:block;white-space:nowrap;font-size:.77em;letter-spacing:.055em;color:#FFF7D6'
    text.textContent = 'HAPPY NEW YEAR '
    const year = document.createElement('span')
    year.style.cssText = 'all:unset;display:block;font-size:2.7em;letter-spacing:-.045em;color:#F5C542'
    year.textContent = '2027'
    text.append(year)
    title.setAttribute('role', 'status')
    title.append(text)
    document.body.append(canvas, title)

    let frameId, timeout
    function remove() {
      clearTimeout(timeout)
      cancelAnimationFrame(frameId)
      window.removeEventListener('resize', resize)
      motion.removeEventListener('change', still)
      canvas.remove()
      title.remove()
      if (!host.isConnected) return
      const ended = new Event('oya27:celebration-end', { cancelable: true })
      if (script.dispatchEvent(ended) && !effectsOnly && !section.querySelector('[data-watch]')) {
        const watch = document.createElement('a')
        watch.dataset.watch = ''
        watch.href = origin + '/celebration'
        watch.target = '_blank'
        watch.rel = 'noopener noreferrer'
        watch.textContent = 'Watch full celebration'
        watch.style.cssText = 'display:block;margin:10px auto;padding:12px;border:1px solid #f5c54266;border-radius:10px;background:#ffffff0a'
        section.insertBefore(watch, link)
      }
    }
    function still() {
      cancelAnimationFrame(frameId)
      canvas.style.opacity = title.style.opacity = '1'
      canvas.width = 1
    }
    timeout = setTimeout(remove, 7400)
    if (motion.matches) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    motion.addEventListener('change', still)
    title.style.opacity = '0'
    let w, h, radius
    function resize() {
      const scale = Math.min(1.5, window.devicePixelRatio || 1, Math.sqrt(1600000 / (innerWidth * innerHeight)))
      w = canvas.width = Math.round(innerWidth * scale)
      h = canvas.height = Math.round(innerHeight * scale)
      radius = Math.min(Math.max(w, h) * .53, Math.min(w, h) * .92)
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
    }
    resize()
    window.addEventListener('resize', resize)
    const rand = Math.random
    const colors = ['#F5C542', '#FFF7D6', '#8B5CF6', '#22C55E']
    const small = innerWidth < 600
    // Each shell has a bright outer ring and slower sparks that fall under gravity.
    const shells = [
      [0, .5, .45, 0], [.78, .16, .3, 2], [1.48, .83, .32, 0],
      [2.64, .31, .68, 3], [3.56, .62, .43, 0],
    ].map(([delay, x, y, color]) => {
      const sparks = Array.from({ length: small ? 136 : 216 }, (_, i) => {
        const a = i * 2.4 + rand() * .09
        const speed = i % 3 ? .23 + rand() * .72 : .92 + rand() * .13
        return [Math.cos(a) * speed, Math.sin(a) * speed, rand() * 6]
      })
      return { delay, x, y, color, sparks }
    })
    const rain = Array.from({ length: small ? 95 : 170 }, () =>
      [rand(), rand() * 4 + 1.1, .26 + rand() * .32, rand() * 6])
    const start = performance.now()
    let last = -100
    function frame(now) {
      const time = (now - start) / 1000
      if (!host.isConnected || time >= 7.4) return remove()
      frameId = requestAnimationFrame(frame)
      if (now - last < (small ? 30 : 15)) return
      last = now
      const fade = Math.min(1, (7.4 - time) / .65)
      canvas.style.opacity = String(fade)
      title.style.opacity = String(Math.max(0, Math.min(fade, (time - .5) * 2)))
      ctx.clearRect(0, 0, w, h)
      const size = Math.max(1, radius / 280)
      for (const shell of shells) {
        const t = time - shell.delay
        if (t < 0 || t > 2.85) continue
        const x = shell.x * w, y = shell.y * h
        if (t < .45) {
          const flash = ctx.createRadialGradient(x,y,0,x,y,radius * .48)
          flash.addColorStop(0, '#FFF7D6')
          flash.addColorStop(1, colors[shell.color] + '00')
          ctx.fillStyle = flash
          ctx.globalAlpha = 1 - t / .45
          ctx.fillRect(0, 0, w, h)
        }
        const r = radius * (1 - Math.exp(-1.75 * t))
        const back = Math.max(0, t - .12)
        const tail = radius * (1 - Math.exp(-1.75 * back))
        const alpha = Math.min(1, (2.85 - t) / 1.7)
        for (let i = 0; i < shell.sparks.length; i++) {
          const [dx, dy, phase] = shell.sparks[i]
          const px = x + dx * r, py = y + dy * r + radius * .075 * t * t
          if (px < 0 || px > w || py < 0 || py > h) continue
          ctx.strokeStyle = i % 3 ? colors[shell.color] : colors[i % 4]
          ctx.globalAlpha = alpha * .55
          ctx.lineWidth = size
          ctx.beginPath()
          ctx.moveTo(x + dx * tail, y + dy * tail + radius * .075 * back * back)
          ctx.lineTo(px, py)
          ctx.stroke()
          ctx.lineWidth = size * 4
          ctx.globalAlpha = alpha * .09
          ctx.stroke()
          ctx.fillStyle = '#FFF7D6'
          ctx.globalAlpha = alpha * (.7 + .3 * Math.sin(phase + t * 16))
          ctx.fillRect(px - size, py - size, size * 2, size * 2)
        }
      }
      ctx.globalAlpha = .85
      rain.forEach(([x, delay, speed, phase], i) => {
        const t = time - delay
        if (t < 0 || t * speed > 1.1) return
        ctx.save()
        ctx.translate(x * w + radius * .06 * Math.sin(phase + 3 * t), h * (t * speed - .05))
        ctx.rotate(phase + t * 3)
        ctx.fillStyle = colors[i % 4]
        ctx.fillRect(-3 * size, 0, (i % 4 ? 5 : 11) * size, 3 * size * Math.cos(phase + t * 6))
        ctx.restore()
      })
    }
    frameId = requestAnimationFrame(frame)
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
