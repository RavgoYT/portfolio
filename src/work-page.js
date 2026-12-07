import { intro, work } from './work.js'
import { me, socials } from './data.js'
import './style.css'
import './work.css'

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const pad = (n) => String(n).padStart(2, '0')
const $ = (s) => document.querySelector(s)

function media(m, lead) {
  const cap = m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''
  let el = ''
  if (m.img) el = `<img src="${esc(m.img)}" alt="${esc(m.caption || '')}" loading="lazy" />`
  else if (m.video) el = `<video src="${esc(m.video)}" muted loop playsinline controls preload="metadata"></video>`
  else if (m.youtube) el = `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${esc(m.youtube)}" title="${esc(m.caption || 'Video')}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`
  return `<figure class="wm${lead ? ' lead' : ''}">${el}${cap}</figure>`
}

function entry(w, i) {
  const [first, ...rest] = w.media
  const shown = first
    ? media(first, true) + (rest.length ? `<div class="wm-more">${rest.map((m) => media(m)).join('')}</div>` : '')
    : `<div class="wm lead empty"><div class="shot-empty"><span>Media to add</span>${w.todo ? `<small>${esc(w.todo)}</small>` : ''}</div></div>`
  return `
  <article class="folder wf" id="${esc(w.id)}">
    <div class="folder-tab"><i class="dot"></i><span>${esc(w.where)}</span><b class="tab-n">${pad(i + 1)}</b></div>
    <div class="folder-body">
      <div class="wf-media">${shown}</div>
      <div class="wf-info">
        <p class="row-k">${esc(w.role)} <i class="sep">/</i> ${esc(w.when)}</p>
        <h2 class="wf-title">${esc(w.title)}</h2>
        <p class="txt lg">${esc(w.summary)}</p>
        <div class="wf-stats">${w.stats.map(([k, v]) => `<div class="row"><p class="row-k">${esc(k)}</p><p class="big sm">${esc(v)}</p></div>`).join('')}</div>
        ${w.links?.length ? `<div class="actions">${w.links.map(([k, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${esc(k)} <span>↗</span></a>`).join('')}</div>` : ''}
        <a class="wf-link" href="#${esc(w.id)}" data-copy="${esc(w.id)}" title="Copy link to this folder">#${esc(w.id)}</a>
      </div>
    </div>
  </article>`
}

const email = socials.find((s) => s.k === 'Email')
$('#work').innerHTML = `
  <header class="work-head">
    <p class="kicker">${esc(me.name)} <b>/ ${esc(intro.title)}</b></p>
    <h1 class="display">${esc(intro.title)}</h1>
    <p class="lede">${esc(intro.lede)}</p>
  </header>
  ${work.map(entry).join('')}
  <footer class="work-foot">
    <a class="btn" href="/">ravgo.dev <span>↗</span></a>
    ${email ? `<a class="btn solid" href="${esc(email.url)}">Email me <span>→</span></a>` : ''}
  </footer>`

// the index: jump to a folder; highlights the one you're looking at
$('#workNav').innerHTML = work.map((w, i) => `<a href="#${esc(w.id)}"><b>${pad(i + 1)}</b>${esc(w.title)}</a>`).join('')
const links = [...document.querySelectorAll('.work-nav a')]
const seen = new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.hash === '#' + e.target.id))
}, { rootMargin: '-40% 0px -55% 0px' })
document.querySelectorAll('.wf').forEach((el) => seen.observe(el))

// clicking a folder's #tag copies its direct link, handy to paste into a call chat
document.addEventListener('click', async (e) => {
  const a = e.target.closest('.wf-link')
  if (!a) return
  const url = location.origin + location.pathname + '#' + a.dataset.copy
  try { await navigator.clipboard.writeText(url); a.textContent = 'Link copied'; setTimeout(() => (a.textContent = '#' + a.dataset.copy), 1400) } catch {}
})

// number keys 1-9 jump to that folder (fast while screen sharing)
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return
  const w = work[+e.key - 1]
  if (w) { e.preventDefault(); location.hash = w.id }
})

// ── Opening ─────────────────────────────────────────────────────────────────
// The main site's opening, gentler: the page starts zoomed out at the back
// (the last folder), angled away in 3D. A dashed course climbs a spine beside
// the folders, each one settling as the line reaches it, while the camera
// rises with it and the page swivels round to face you; then it eases up to
// full size on the title, which rises in. Any key or click fast-forwards it; direct folder links,
// narrow screens and reduced motion skip straight to the end.
const root = document.documentElement
const main = $('#work')
const h1 = $('.work-head .display')
h1.setAttribute('aria-label', h1.textContent)
h1.innerHTML = [...h1.textContent].map((c, i) => `<span class="ch" style="--i:${i}" aria-hidden="true">${esc(c)}</span>`).join('')
const lightUp = () => root.classList.add('lit')
const playing = !matchMedia('(prefers-reduced-motion: reduce)').matches && !location.hash && innerWidth > 1000
if (!playing) { root.classList.add('booted'); requestAnimationFrame(() => setTimeout(lightUp, 80)) }
else { root.classList.add('booting'); scrollTo(0, 0); document.fonts.ready.then(play) }

function play() {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
  const lerp = (a, b, t) => a + (b - a) * t
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
  const easeS = (t) => -(Math.cos(Math.PI * t) - 1) / 2
  const folders = [...document.querySelectorAll('.wf')]
  const grid = $('.grid')

  // the spine: from under the title, down the left edge of the folders, a pin at each tab
  const base = main.getBoundingClientRect()
  const at = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height } }
  const head = at($('.work-head')), first = at(folders[0])
  const sx = first.x - 34
  const pts = [[sx, head.y + head.h - 10], ...folders.map((f) => { const r = at(f); return [sx, r.y + 20] })]
  pts.push([sx, at(folders[folders.length - 1]).y + at(folders[folders.length - 1]).h])
  pts.reverse() // start at the back
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const len = cum[cum.length - 1]
  const thr = folders.map((_, i) => cum[pts.length - 2 - i] / len) // when the climbing line reaches each tab

  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('class', 'course work-course'); svg.setAttribute('aria-hidden', 'true')
  svg.innerHTML = `<polyline class="course-line" /><g>${pts.slice(1, -1).map(([x, y]) => `<circle class="course-pin" cx="${x}" cy="${y}" r="5" />`).join('')}</g><circle class="course-head" r="6" />`
  main.prepend(svg)
  const line = svg.querySelector('.course-line'), tip = svg.querySelector('.course-head')
  const routeTo = (p) => {
    const d = p * len, out = [pts[0]]
    for (let i = 1; i < pts.length; i++) {
      if (cum[i] <= d) { out.push(pts[i]); continue }
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)
      out.push([ax + (bx - ax) * t, ay + (by - ay) * t]); break
    }
    line.setAttribute('points', out.join(' ')); return out[out.length - 1]
  }

  const hud = document.createElement('div'); hud.className = 'boot-hud'; hud.setAttribute('aria-hidden', 'true')
  hud.innerHTML = '<span>Opening the files</span><b>000%</b>'; document.body.append(hud)
  const hudV = hud.querySelector('b')

  // gentler than the main site's, and shorter overall
  const PACE = 1.2 // 1 = original speed; 1.2 = 20% faster
  const B = Object.fromEntries(Object.entries({ grid: 600, draw0: 250, draw1: 2100, dive0: 1700, dive1: 3300, lit: 2900, end: 3600 }).map(([k, v]) => [k, v / PACE]))
  const Z0 = 0.44, SWIVEL = [10, 24] // starting tilt in degrees: back, and to the side
  const vh = innerHeight, front = vh / 2
  let t = 0, last = 0, speed = 1, done = false
  const fast = () => { speed = 3 }
  for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(ev, fast, { passive: true })

  function frame(now) {
    t += Math.min(250, now - (last || now)) * speed; last = now
    const p = easeS(clamp((t - B.draw0) / (B.draw1 - B.draw0)))
    const [hx, hy] = routeTo(p); tip.setAttribute('cx', hx); tip.setAttribute('cy', hy)
    hudV.textContent = String(Math.round(p * 100)).padStart(3, '0') + '%'
    folders.forEach((f, i) => {
      const k = smooth(thr[i] - 0.05, thr[i] + 0.05, p)
      f.style.opacity = k
      f.style.transform = `translateY(${(1 - k) * 28}px) rotate(${(1 - k) * (i % 2 ? -1.2 : 1.2)}deg)`
    })
    const e = easeIO(clamp((t - B.dive0) / (B.dive1 - B.dive0)))
    const z = Math.exp(lerp(Math.log(Z0), 0, e))
    // the camera rides up with the line, then settles on the top of the page
    const c = lerp(Math.max(front, hy), front, e)
    const sw = 1 - easeIO(clamp(t / B.dive1)) // swivel from angled-away to face-on
    main.style.transformOrigin = `50% ${c}px`
    main.style.transform = `translateY(${front - c}px) perspective(1800px) rotateX(${sw * SWIVEL[0]}deg) rotateY(${sw * SWIVEL[1]}deg) scale(${z})`
    svg.style.setProperty('--u', 1 / z)
    // the paper zooms with the page
    const g1 = 48 * z + 'px', g2 = 240 * z + 'px'
    grid.style.backgroundSize = `${g1} ${g1}, ${g1} ${g1}, ${g2} ${g2}, ${g2} ${g2}`
    grid.style.opacity = smooth(0, B.grid, t)
    if (t > B.lit) lightUp()
    if (t > B.end && !done) return finish()
    requestAnimationFrame(frame)
  }
  function finish() {
    done = true; lightUp()
    routeTo(1)
    main.style.transform = ''; main.style.transformOrigin = ''; grid.style.opacity = ''; grid.style.backgroundSize = ''
    folders.forEach((f) => { f.style.opacity = ''; f.style.transform = '' })
    for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) removeEventListener(ev, fast)
    root.classList.remove('booting'); root.classList.add('booted')
    setTimeout(() => hud.remove(), 800)
  }
  grid.style.opacity = 0
  requestAnimationFrame(frame)
}
