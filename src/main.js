import Lenis from 'lenis'
import { me, socials, siteNotes, hiddenSites, extraSites, firstSites, instagramLinks, astroNotes } from './data.js'
import found from './sites.json'
import feed from './instagram.json'
import astroSizes from './astro.json'
// pulled feed if the build has a token, otherwise your hand-picked photos
const dropped = Object.entries(import.meta.glob('/src/photos/*.webp', { eager: true, query: '?url', import: 'default' }))
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([path, src]) => { const f = path.split('/').pop(); const orig = Object.keys(instagramLinks).find((k) => k.replace(/\.[^.]+$/, '') === f.replace(/\.webp$/, '')); return { src, url: instagramLinks[orig] || socials.find((s) => s.k === 'Instagram')?.url || '#' } })
const insta = feed.length ? feed : dropped
// astro/: the caption is the file name, so "01 Orion Nebula - M42.jpg" reads
// "Orion Nebula | M42" (the number only sets the order). astroNotes overrides it.
const noteOrder = Object.keys(astroNotes).map((k) => k.replace(/\.[^.]+$/, ''))
const rank = (path) => { const i = noteOrder.indexOf(path.split('/').pop().replace(/\.webp$/, '')); return i < 0 ? 1e3 : i }
const astro = Object.entries(import.meta.glob('/src/astro/*.webp', { eager: true, query: '?url', import: 'default' }))
  .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b, undefined, { numeric: true }))
  .map(([path, src]) => {
    const base = path.split('/').pop().replace(/\.webp$/, '')
    const note = Object.entries(astroNotes).find(([k]) => k.replace(/\.[^.]+$/, '') === base)?.[1]
    const auto = /^_?(dsc|img|idg|pxl|dji)[-_ ]?\d/i.test(base) ? '' : base.replace(/^\d+[-_ .]*/, '').replace(/_/g, ' ').replace(/\s+-\s+/g, ' | ').trim()
    const [w, h] = astroSizes[base + '.webp'] || [3, 2]
    return { src, caption: note ?? auto, ratio: w / h }
  })
import { loadProjects, loadReadme, ago } from './github.js'
import './style.css'

history.scrollRestoration = 'manual'
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const pad = (n) => String(n).padStart(2, '0')
const html = document.documentElement
const world = $('#world'), grid = $('#grid')
const flat = innerWidth < 760
if (flat) html.classList.add('flat')

// ── Pieces ──────────────────────────────────────────────────────────────────
const folder = (tab, body, cls = '', right = '') => `
  <article class="folder ${cls}">
    <div class="folder-tab"><i class="dot"></i><span>${tab}</span>${right}</div>
    <div class="folder-body">${body}</div>
  </article>`
const row = (k, v, cls = '') => `<div class="row ${cls}"><p class="row-k">${k}</p>${v}</div>`
const big = (v, size) => `<p class="big"${size ? ` style="font-size:${size}px"` : ''}>${v}</p>`
const nameSize = (s) => (s.length > 19 ? 34 : s.length > 15 ? 40 : s.length > 11 ? 50 : s.length > 7 ? 62 : 76)
const ext = (url, label, cls = 'btn') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${label} <span>↗</span></a>`

function socialRow(s) {
  const inner = `<p class="row-k">${esc(s.k)}</p><p class="big sm"${s.v.length > 18 ? ' style="font-size:24px"' : ''}>${esc(s.v)}</p><span class="arr">${s.copy && !s.url ? 'Copy' : '↗'}</span>`
  if (s.url) return `<a class="row link-row" href="${esc(s.url)}"${s.url.startsWith('mailto') ? '' : ' target="_blank" rel="noopener"'}>${inner}</a>`
  return `<button class="row link-row" data-copy="${esc(s.copy)}" data-what="${esc(s.k)}">${inner}</button>`
}
const visibleSocials = socials.filter((s) => s.url || s.copy)
const email = socials.find((s) => s.k === 'Email')
const sub = (h) => h.replace(/\.ravgo\.dev$/, '')
const sites = [...found, ...extraSites].filter((s) => !hiddenSites.includes(sub(s.host)))
  .map((s) => ({ ...s, note: siteNotes[sub(s.host)] || s.title || 'Live' }))
  .sort((a, b) => ((firstSites.indexOf(sub(a.host)) + 1 || 99) - (firstSites.indexOf(sub(b.host)) + 1 || 99)))

const photo = me.photo
  ? `<img class="shot-img" src="${esc(me.photo)}" alt="Rav" />`
  : `<div class="shot-empty"><span>[ photo | me.jpg ]</span></div>`

// ── World layout (desktop) ──────────────────────────────────────────────────
// Every item has world coords; the camera glides between "stops":
// intro → sideways to the live sites → down to the projects, which wind
// right, up a diagonal, back left, up again, like climbing a switchback.
const items = []   // { el, x, y, w, from, rot, depth, boot }
const stops = []   // { x, y, sec, label, anchor }
function place(sec, html, { x, y, w, from = [0, 90], rot = 0, depth = 0, boot = -1, cls = 'item', center = false }) {
  const el = document.createElement('div')
  el.className = cls; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px'
  el.innerHTML = html
  sec.append(el)
  const it = { el, x, y, w, from, rot, depth, boot, center, k: -1 }
  items.push(it); return it
}
const section = (id, name) => {
  const s = document.createElement('section'); s.className = 'sec'; s.id = id; s.dataset.name = name
  world.append(s); return s
}

// Intro: who, a photo, where to find me. Visible the moment the page opens.
const intro = section('intro', 'Hi')
place(intro, `
  <p class="kicker">Hey, I'm</p>
  <h1 class="hero" aria-label="${esc(me.name)}">${[...me.name].map((c, i) => `<span class="ch" style="--i:${i}" aria-hidden="true">${esc(c)}</span>`).join('')}</h1>
  <p class="lede">${esc(me.intro)}</p>
  <p class="cue">Scroll <span>→</span> to see what I've made</p>`,
  { x: -690, y: -300, w: 560, from: [-160, 40], boot: 0, cls: 'item type' })
place(intro, folder('About', `
  <div class="shot">${photo}</div>
  ${me.id.map(([k, v]) => row(k, big(esc(v), 40))).join('')}
  ${row('Local time', `<p class="big" style="font-size:40px" data-clock>--:--</p>`)}`, 'id'),
  { x: -90, y: -335, w: 330, from: [60, -180], rot: -1.5, boot: 1 })
place(intro, folder('Elsewhere', visibleSocials.map(socialRow).join(''), 'social'),
  { x: 280, y: -300, w: 390, from: [200, 80], rot: 1.5, boot: 2 })
stops.push({ x: 0, y: 0, sec: 'intro', label: 'Hi' })

// Live sites: straight across to the right
const siteSec = section('sites', 'Sites')
const SX = 1480, SY = 80
place(siteSec, `<p class="kicker">Up and running <b>(${sites.length})</b></p><h2 class="display">Live sites</h2>`,
  { x: SX - 440, y: SY - 430, w: 900, from: [220, -40], depth: -0.06, cls: 'item type' })
const siteFolder = place(siteSec, folder('ravgo.dev', `<div class="site-grid">${sites.map((x, i) => `
    <a class="row link-row site" href="${esc(x.url)}" target="_blank" rel="noopener">
      <p class="row-k"><b class="site-n">${pad(i + 1)}</b>${esc(x.note)}</p><p class="big sm">${esc(x.host)}</p><span class="arr">↗</span>
    </a>`).join('')}</div>`, 'sites', `<b class="tab-n">${pad(sites.length)}</b>`),
  { x: SX - 440, y: SY, w: 880, from: [320, 60], rot: 1, center: true })
stops.push({ x: SX, y: SY, sec: 'sites', label: 'Live sites', anchor: siteFolder, oy: -110 })

// Projects: header on the way down, then the switchback
const projSec = section('projects', 'Projects')
const P0 = { x: SX + 1050, y: SY + 1060 }
const header = place(projSec, `
  <p class="kicker">Things I've made <b id="projCount"></b></p>
  <h2 class="display">Projects</h2>
  <p class="lede sm">Pulled live from <a href="https://github.com/${me.github}" target="_blank" rel="noopener">github.com/${me.github}</a>. Open a folder for screenshots, links and the readme.</p>`,
  { x: P0.x - 1080, y: P0.y - 260, w: 760, from: [-80, 200], depth: -0.08, cls: 'item type' })
const rail = document.createElement('div'); rail.className = 'rail'; projSec.append(rail)
const astroSec = section('astro', 'Astro')
const endSec = section('say', 'Say hi')

// moves between consecutive projects: R = sideways, U = diagonal up-right, L = back left
const MOVES = ['R', 'R', 'U', 'L', 'L', 'U']
const MOVE = { R: [520, 0], L: [-520, 0], U: [380, -880] }
function path(n) {
  const pts = [{ ...P0 }]
  for (let i = 1; i <= n; i++) {
    const [dx, dy] = MOVE[MOVES[(i - 1) % MOVES.length]], p = pts[i - 1]
    pts.push({ x: p.x + dx, y: p.y + dy, dx, dy })
  }
  return pts
}

// ── Projects ────────────────────────────────────────────────────────────────
let P = []
function projectCard(p, i) {
  const many = p.images.length > 1
  return folder(esc(p.lang || 'Project'), `
    <div class="shot${p.images[0].og ? ' og' : ''}"><img class="shot-img" src="${esc(p.images[0].src)}" alt="${esc(p.title)}" loading="lazy" /></div>
    <div class="shot-foot">
      <p class="cap">${esc(p.images[0].caption || '')}</p>
      ${many ? `<div class="arrows"><button class="arw" data-step="-1" aria-label="Previous image">←</button><button class="arw" data-step="1" aria-label="Next image">→</button></div>` : ''}
    </div>
    ${row('Project ' + pad(i + 1), big(esc(p.title), nameSize(p.title)))}
    ${p.blurb ? row('What it is', `<p class="txt">${esc(p.blurb)}</p>`) : ''}
    <div class="row pair"><div><p class="row-k">Updated</p>${big(ago(p.pushed), 34)}</div>${p.showcase
      ? (p.facts[0] ? `<div><p class="row-k">${esc(p.facts[0][0])}</p>${big(esc(p.facts[0][1]), 34)}</div>` : '')
      : `<div><p class="row-k">Stars</p>${big(p.stars, 34)}</div>`}</div>
    <div class="actions">
      <button class="btn solid" data-open="${i}">Open folder <span>→</span></button>
      ${p.live ? ext(p.live, p.liveLabel || 'Site') : ''}
    </div>`, 'project', `<b class="tab-n">${pad(i + 1)}</b>`)
}

function buildProjects(list, loading = false) {
  P = list
  rail.innerHTML = ''; astroSec.innerHTML = ''; endSec.innerHTML = ''
  items.splice(items.indexOf(header) + 1)
  stops.length = 2
  $('#projCount').textContent = list.length ? `(${list.length})` : ''
  stops.push({ x: 0, y: 0, sec: 'projects', label: 'Projects', anchor: header })

  const n = Math.max(list.length, 1), pts = path(n + 1)
  list.forEach((p, i) => {
    const { x, y, dx = 400, dy = 200 } = pts[i]
    // each card arrives from the direction the camera is travelling
    const it = place(rail, projectCard(p, i), { x: x - 200, y, w: 400, from: [dx * 0.4, dy * 0.25], rot: dx < 0 ? -1.2 : 1.2, center: true })
    stops.push({ x, y, sec: 'projects', label: `Project ${pad(i + 1)} / ${pad(list.length)}`, anchor: it })
    const el = it.el.firstElementChild
    el.dataset.i = i
    el.addEventListener('click', (e) => {
      const a = e.target.closest('a, .arw')
      if (a?.classList.contains('arw')) return flip(el, p, +a.dataset.step)
      if (!a) openViewer(i)
    })
  })
  if (!list.length) {
    const it = place(rail, folder('GitHub', loading ? row('One sec', big('Loading…', 50)) : row('Hmm', big('GitHub is napping', 44)) +
      `<p class="txt">Couldn't reach the API just now. Everything lives at <a href="https://github.com/${me.github}" target="_blank" rel="noopener">github.com/${me.github}</a>.</p>`),
      { x: P0.x - 200, y: P0.y, w: 400, center: true })
    stops.push({ x: P0.x, y: P0.y, sec: 'projects', label: 'Projects', anchor: it })
  }

  // After the last project the route climbs above the switchback: a row of
  // astro photos, then Instagram, then the end. Each piece goes above the last.
  const GAP = 300
  let cur = { x: pts[n - 1].x, top: Math.min(...pts.slice(0, n).map((q) => q.y)) - 340 }
  const above = (sec, html, w, shift, label, opts = {}) => {
    const it = place(sec, html, { x: 0, y: 0, w, from: [0, -160], center: true, ...opts })
    const h = it.el.offsetHeight || 500, cx = cur.x + shift, cy = cur.top - GAP - h / 2
    it.x = cx - w / 2; it.y = cy; it.el.style.left = it.x + 'px'; it.el.style.top = cy + 'px'
    stops.push({ x: cx, y: cy, sec: sec.id, label, anchor: it })
    cur = { x: cx, top: cy - h / 2 }
    return it
  }

  if (astro.length) {
    const H = 600, GAPX = 170 // every photo the same height, as wide as its own shape
    const widths = astro.map((a) => Math.round(H * a.ratio))
    const W = widths[0], at = widths.map((w, i) => widths.slice(0, i).reduce((s, x) => s + x + GAPX, 0) + w / 2 - W / 2)
    const shots = astro.map((a, i) => place(astroSec, `
      <figure class="astro-shot">
        <button class="astro-img" style="width:${widths[i]}px;aspect-ratio:${a.ratio.toFixed(4)}" data-astro="${i}" aria-label="View ${esc(a.caption || 'photo ' + (i + 1))} larger"><img src="${esc(a.src)}" alt="${esc(a.caption || 'Astrophotograph')}" loading="lazy" /></button>
        ${a.caption ? `<figcaption class="row"><p class="row-k">${pad(i + 1)} / ${pad(astro.length)}</p><p class="big sm">${esc(a.caption)}</p></figcaption>` : ''}
      </figure>`, { x: 0, y: 0, w: Math.max(widths[i], 460), from: [260, 40], rot: 0.6 }))
    const h = H + 140 // photo + caption; every photo's top edge lines up
    const x0 = cur.x - 140, cy = cur.top - GAP - 120 - h / 2
    shots.forEach((it, i) => {
      const cx = x0 + at[i]
      it.x = cx - widths[i] / 2; it.y = cy - h / 2; it.el.style.left = it.x + 'px'; it.el.style.top = it.y + 'px'
      stops.push({ x: cx, y: cy, sec: 'astro', label: `Astro ${pad(i + 1)} / ${pad(astro.length)}`, anchor: null })
    })
    const head = place(astroSec, `<p class="kicker">Astrophotography <b>(${astro.length})</b></p><h2 class="display">Night sky</h2>`,
      { x: x0 - W / 2, y: cy - h / 2 - 250, w: 900, from: [-80, -120], depth: -0.06, cls: 'item type' })
    astroSec.prepend(head.el) // header first when the page is a plain column (phones)
    stops.splice(stops.length - astro.length, 0, { x: x0, y: cy - 60, sec: 'astro', label: 'Night sky', anchor: null })
    stops[stops.length - astro.length - 1].anchorHead = head
    cur = { x: x0 + at[astro.length - 1], top: cy - h / 2 - 260 }
  }

  const ig = socials.find((s) => s.k === 'Instagram')
  if (insta.length) {
    above(endSec, folder('Instagram', `
      <div class="ig-grid">${insta.map((m) => `<a href="${esc(m.url)}" target="_blank" rel="noopener" title="${esc(m.caption)}"><img src="${esc(m.src)}" alt="${esc(m.caption || 'Instagram post')}" loading="lazy" />${m.video ? '<span class="ig-play">▶</span>' : ''}</a>`).join('')}</div>
      ${row('Off the clock', big(esc(ig?.v || 'Instagram'), 34))}
      ${ig?.url ? `<div class="actions">${ext(ig.url, 'Follow', 'btn solid')}</div>` : ''}`, 'insta', `<b class="tab-n">${pad(insta.length)}</b>`),
      400, 420, 'Instagram', { rot: 1.2 })
  }

  // The end: one more climb
  above(endSec, `
    <p class="kicker">That's the tour</p>
    <h2 class="display xl">Say hi.</h2>
    ${email ? `<a class="mail" href="${esc(email.url)}">${esc(email.v)}</a>` : ''}
    <div class="end-links">${visibleSocials.filter((x) => x !== email).map((x) => x.url ? ext(x.url, esc(x.k), 'chip') : `<button class="chip" data-copy="${esc(x.copy)}" data-what="${esc(x.k)}">${esc(x.k)} <span>⧉</span></button>`).join('')}</div>
    <p class="foot">© ${new Date().getFullYear()} Rav | Made in Seattle</p>`,
    800, -380, 'Say hi', { cls: 'item type center' })

  measure()
}

function flip(card, p, step) {
  const i = (+card.dataset.img || 0) + step, n = p.images.length, k = ((i % n) + n) % n
  card.dataset.img = k
  const img = $('.shot-img', card)
  img.classList.add('swap')
  setTimeout(() => { img.src = p.images[k].src; $('.cap', card).textContent = p.images[k].caption || ''; img.classList.remove('swap') }, 160)
}

// ── Opening ─────────────────────────────────────────────────────────────────
// The page opens on the whole sheet seen from far away. A dashed course plots
// itself through every stop on the route, each folder stamps down as the line
// reaches it, then the camera dives to the start and the name punches in.
// Any scroll, key or click fast-forwards it; reduced motion skips it.
const svgNS = 'http://www.w3.org/2000/svg'
const course = document.createElementNS(svgNS, 'svg')
course.setAttribute('class', 'course'); course.setAttribute('aria-hidden', 'true')
course.innerHTML = '<polyline class="course-line" /><g class="course-pins"></g><circle class="course-head" />'
world.prepend(course)
const cLine = course.querySelector('.course-line'), cPins = course.querySelector('.course-pins'), cHead = course.querySelector('.course-head')
const hud = document.createElement('div'); hud.className = 'boot-hud'; hud.setAttribute('aria-hidden', 'true')
hud.innerHTML = '<span id="hudK">Plotting course</span><b id="hudV">000%</b>'
document.body.append(hud)

const boot = { on: !reduce && !flat, t: 0, last: 0, speed: 1, lit: false }
// timings in ms at full speed; PACE stretches them all (0.85 = 85% speed)
const PACE = 0.85
const B = Object.fromEntries(Object.entries({ grid: 450, draw0: 250, draw1: 2150, dive0: 2000, dive1: 3400, lit: 3100, end: 3800 }).map(([k, v]) => [k, v / PACE]))
const ZMIN = 0.19 // never pull back so far the folders turn to specks
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const easeS = (t) => -(Math.cos(Math.PI * t) - 1) / 2
let route = { pts: [], cum: [0], len: 1 }
function buildRoute() {
  const pts = stops.map((s) => [s.x, s.y]), cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  route = { pts, cum, len: cum[cum.length - 1] || 1 }
  cPins.innerHTML = pts.map(([x, y]) => `<circle class="course-pin" cx="${x}" cy="${y}" />`).join('')
  // when each item stamps down: the moment the course reaches its nearest stop
  for (const it of items) {
    const cx = it.x + it.w / 2, cy = it.y + (it.h || 300) / 2
    let best = 0, bd = Infinity
    pts.forEach(([x, y], i) => { const d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; best = i } })
    it.thr = cum[best] / route.len
  }
  if (!boot.on) cLine.setAttribute('points', pts.join(' '))
}
function routeTo(p) { // the course drawn up to fraction p; returns its tip
  const d = p * route.len, out = [route.pts[0]]
  for (let i = 1; i < route.pts.length; i++) {
    if (route.cum[i] <= d) { out.push(route.pts[i]); continue }
    const [ax, ay] = route.pts[i - 1], [bx, by] = route.pts[i], t = (d - route.cum[i - 1]) / (route.cum[i] - route.cum[i - 1] || 1)
    out.push([ax + (bx - ax) * t, ay + (by - ay) * t]); break
  }
  cLine.setAttribute('points', out.join(' '))
  return out[out.length - 1]
}
function overview(vw, vh) { // the camera that fits the whole sheet on screen
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const it of items) { x0 = Math.min(x0, it.x); y0 = Math.min(y0, it.y); x1 = Math.max(x1, it.x + it.w); y1 = Math.max(y1, it.y + (it.h || 300)) }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(vw * 0.86 / (x1 - x0), vh * 0.74 / (y1 - y0)) }
}
function lightUp() { if (!boot.lit) { boot.lit = true; html.classList.add('lit') } }
function endBoot() {
  boot.on = false; lightUp()
  cLine.setAttribute('points', route.pts.join(' '))
  html.classList.remove('booting'); html.classList.add('booted'); grid.style.opacity = ''
  lenis.start()
}
for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(ev, () => { if (boot.on) boot.speed = 4 }, { passive: true })

// Centers of items depend on their rendered height.
function measure() {
  for (const it of items) { it.h = it.el.offsetHeight; if (it.center) { it.y0 ??= it.y; it.y = it.y0 - it.h / 2; it.el.style.top = it.y + 'px' } }
  for (const s of stops) if (s.anchor) { s.x = s.anchor.x + s.anchor.w / 2; s.y = s.anchor.y + s.anchor.h / 2 + (s.oy || 0) }
  for (const s of stops) if (s.anchorHead) { const h = s.anchorHead; s.x = h.x + 440; s.y = h.y + 260 }
  buildRoute()
  layout()
}

// ── Scroll → camera ─────────────────────────────────────────────────────────
let segs = [], total = 0
function layout() {
  if (flat) { $('#track').style.height = '0px'; return }
  const vh = innerHeight; let at = 0
  segs = stops.slice(1).map((b, i) => {
    const a = stops[i], len = Math.max(Math.hypot(b.x - a.x, b.y - a.y) * 1.05, vh * 0.7)
    const g = { a, b, y0: at, y1: at + len }; at += len; return g
  })
  total = at
  $('#track').style.height = total + innerHeight + 'px'
  lenis?.resize()
}
// dwell: slow near each stop so cards rest in the middle of the screen
const dwell = (t) => t - Math.sin(2 * Math.PI * t) / (2 * Math.PI) * 0.75

const cam = { x: 0, y: 0, sec: '', label: '' }
function frame(y, now) {
  const vw = innerWidth, vh = innerHeight
  let x = 0, yy = 0, near = stops[0]
  if (segs.length) {
    const g = segs.find((s) => y < s.y1) || segs[segs.length - 1]
    const t = dwell(clamp((y - g.y0) / (g.y1 - g.y0)))
    x = lerp(g.a.x, g.b.x, t); yy = lerp(g.a.y, g.b.y, t); near = t < 0.5 ? g.a : g.b
  }
  let z = clamp(Math.min(vw / 1440, vh / 880), 0.58, 1.12)
  let headP = 1
  if (boot.on) {
    boot.t += Math.min(250, now - (boot.last || now)) * boot.speed; boot.last = now
    const T = boot.t, ov = overview(vw, vh)
    headP = easeS(clamp((T - B.draw0) / (B.draw1 - B.draw0)))
    const [hx, hy] = routeTo(headP)
    // pulled back: the whole sheet if it fits, otherwise ride along behind the course as it draws
    const zo = Math.max(ov.z, ZMIN), [a, b] = route.pts
    const fx = ov.z >= ZMIN ? ov.x : lerp((a[0] + (b || a)[0]) / 2, hx, 0.55)
    const fy = ov.z >= ZMIN ? ov.y : lerp((a[1] + (b || a)[1]) / 2, hy, 0.55)
    const e = easeIO(clamp((T - B.dive0) / (B.dive1 - B.dive0)))
    const zz = Math.exp(lerp(Math.log(zo), Math.log(z), e))
    // then dive: move in proportion to 1/zoom so it feels like flying straight in
    const f = (1 / zz - 1 / zo) / (1 / z - 1 / zo)
    x = lerp(fx, x, f); yy = lerp(fy, yy, f); z = zz
    cHead.setAttribute('cx', hx); cHead.setAttribute('cy', hy)
    grid.style.opacity = smooth(0, B.grid, T)
    $('#hudV').textContent = String(Math.round(headP * 100)).padStart(3, '0') + '%'
    if (headP >= 1) $('#hudK').textContent = 'Course set'
    if (T > B.lit) lightUp()
    if (T > B.end) endBoot()
  }
  // keep the course the same weight on screen at any zoom
  if (z !== cam.z) { // only when the zoom changes
    cam.z = z; course.style.setProperty('--u', 1 / z)
    cHead.setAttribute('r', 6 / z)
    for (const c of cPins.children) c.setAttribute('r', 4 / z)
  }
  cam.x = x; cam.y = yy
  const ox = vw / 2 - x * z, oy = vh / 2 - yy * z
  world.style.transform = `translate3d(${ox}px, ${oy}px, 0) scale(${z})`
  grid.style.backgroundPosition = `${ox}px ${oy}px`
  const g1 = 48 * z + 'px', g2 = 240 * z + 'px'
  grid.style.backgroundSize = `${g1} ${g1}, ${g1} ${g1}, ${g2} ${g2}, ${g2} ${g2}`

  for (const it of items) {
    const cx = it.x + it.w / 2, cy = it.y + (it.h || 300) / 2
    const sx = (cx - x) * z, sy = (cy - yy) * z
    let k = smooth(1.5, 0.72, Math.hypot(sx / (vw * 0.6), sy / (vh * 0.6)))
    // during the opening, each item stamps down when the course reaches it
    const kb = boot.on ? smooth(it.thr ?? 0, (it.thr ?? 0) + 0.07, headP) : 1
    k = Math.min(k, kb)
    const px = -(cx - x) * it.depth, py = -(cy - yy) * it.depth
    const r = (1 - k) * (it.rot || 1.5) * 4
    it.el.style.transform = `translate3d(${it.from[0] * (1 - k) + px}px, ${it.from[1] * (1 - k) + py}px, 0) rotate(${r}deg) scale(${1 + (1 - kb) * 0.35})`
    it.el.style.opacity = k.toFixed(3)
    it.el.style.pointerEvents = k > 0.6 ? '' : 'none'
  }
  if (near.label !== cam.label) { cam.label = near.label; $('#count').textContent = near.label }
  setCurrent(near.sec)
}

// ── Lenis ───────────────────────────────────────────────────────────────────
const lenis = new Lenis({ lerp: reduce ? 1 : 0.08, wheelMultiplier: 0.9, smoothWheel: !reduce })
if (import.meta.env.DEV) window.lenis = lenis
function raf(now) { lenis.raf(now); if (!flat) frame(lenis.scroll, now); requestAnimationFrame(raf) }

// ── Menu ────────────────────────────────────────────────────────────────────
const menu = $('#menu'), btn = $('#menuBtn')
const chapters = [['intro', 'Hi'], ['sites', 'Live sites'], ['projects', 'Projects'], ...(astro.length ? [['astro', 'Night sky']] : []), ['say', 'Say hi']]
$('#menuList').innerHTML = chapters.map(([id, n], i) => `<li style="--i:${i}"><a href="#${id}" data-go="${id}"><b>·</b>${n}</a></li>`).join('')
$('#menuSocials').innerHTML = visibleSocials.filter((s) => s !== email).map((s) =>
  s.url ? `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.k)}</a></li>` : `<li><button data-copy="${esc(s.copy)}" data-what="${esc(s.k)}">${esc(s.k)}</button></li>`).join('')
if (email) $('#menuCta').href = email.url; else $('#menuCta').remove()
const setMenu = (o) => { menu.classList.toggle('open', o); btn.setAttribute('aria-expanded', o) }
btn.addEventListener('click', () => setMenu(!menu.classList.contains('open')))
addEventListener('pointerdown', (e) => !menu.contains(e.target) && setMenu(false))
let current = ''
function setCurrent(sec) {
  if (sec === current) return
  current = sec
  $$('.menu-list a').forEach((a) => a.classList.toggle('current', a.dataset.go === sec))
}
function go(id) {
  setMenu(false)
  if (flat) return lenis.scrollTo(id === 'intro' ? 0 : $('#' + id), { offset: -70, duration: 1.4 })
  const k = stops.findIndex((s) => s.sec === id)
  const y = k <= 0 ? 0 : segs[k - 1].y1
  lenis.scrollTo(y, { duration: reduce ? 0 : 2.4, easing: (t) => 1 - (1 - t) ** 4 })
}
document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go) }
  const c = e.target.closest('[data-copy]')
  if (c) { navigator.clipboard?.writeText(c.dataset.copy).then(() => toast(`${c.dataset.what} copied: ${c.dataset.copy}`), () => toast(c.dataset.copy)) }
})
let toastT
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200) }

// ── Project viewer: the folder opens into a full sheet ──────────────────────
const viewer = $('#viewer')
let vi = -1, vimg = 0
const pairs = (a) => a.reduce((o, x, k) => (k % 2 ? o[o.length - 1].push(x) : o.push([x]), o), [])
function openViewer(i) {
  vi = (i + P.length) % P.length; vimg = 0
  const p = P[vi]
  viewer.innerHTML = `
    <div class="scrim" data-close></div>
    <article class="folder sheet">
      <div class="folder-tab"><i class="dot"></i><span>Project ${pad(vi + 1)} / ${pad(P.length)}</span><b class="tab-n">${esc(p.lang || '')}</b></div>
      <div class="folder-body" data-lenis-prevent>
        <div class="sheet-bar">
          <button class="arw" data-nav="-1" aria-label="Previous project">←</button>
          <button class="arw" data-nav="1" aria-label="Next project">→</button>
          <button class="close" data-close>Close <span>✕</span></button>
        </div>
        <div class="sheet-grid">
          <div class="gallery">
            <div class="shot big-shot${p.images[0].og ? ' og' : ''}"><img class="shot-img" src="${esc(p.images[0].src)}" alt="${esc(p.title)}" /></div>
            ${p.images.length > 1 ? `<div class="thumbs">${p.images.map((m, k) => `<button class="thumb${k ? '' : ' on'}" data-img="${k}"><img src="${esc(m.src)}" alt="" /></button>`).join('')}</div>` : ''}
            <p class="cap" id="vcap">${esc(p.images[0].caption || '')}</p>
          </div>
          <div class="info">
            ${row('Project', big(esc(p.title), flat ? Math.floor(Math.min(nameSize(p.title) + 12, (innerWidth - 60) / (p.title.length * 0.54))) : nameSize(p.title) + 12))}
            ${p.blurb ? `<p class="txt lg">${esc(p.blurb)}</p>` : ''}
            <div class="actions">
              ${p.live ? ext(p.live, p.liveLabel || 'Open site', 'btn solid') : ''}
              ${p.url ? ext(p.url, 'View code') : ''}
            </div>
            ${p.showcase
              ? pairs(p.facts).map(([a, b]) => `<div class="row pair">${[a, b].filter(Boolean).map(([k, v]) => `<div><p class="row-k">${esc(k)}</p>${big(esc(v), 34)}</div>`).join('')}</div>`).join('')
              : `<div class="row pair"><div><p class="row-k">Language</p>${big(esc(p.lang || '—'), 34)}</div><div><p class="row-k">Stars</p>${big(p.stars, 34)}</div></div>`}
            <div class="row pair"><div><p class="row-k">Started</p>${big(new Date(p.created).getUTCFullYear(), 34)}</div><div><p class="row-k">${p.showcase ? 'Last update' : 'Last push'}</p>${big(ago(p.pushed), 34)}</div></div>
            ${p.topics.length ? row('Topics', `<p class="topics">${p.topics.map((t) => `<span>${esc(t)}</span>`).join('')}</p>`) : ''}
          </div>
        </div>
        <section class="readme">
          <p class="row-k">${p.showcase ? 'About' : 'Readme'}</p>
          <div class="md" id="readme"><p class="txt">Loading…</p></div>
        </section>
      </div>
    </article>`
  viewer.hidden = false
  requestAnimationFrame(() => viewer.classList.add('open'))
  lenis.stop(); html.classList.add('locked')
  history.replaceState(null, '', '#' + p.name)
  $('.close', viewer).focus({ preventScroll: true })
  loadReadme(p).then((h) => { if (P[vi] === p) $('#readme').innerHTML = h || '<p class="txt">No readme yet.</p>' })
    .catch(() => { if (P[vi] === p) $('#readme').innerHTML = `<p class="txt">Couldn't load the readme. <a href="${esc(p.url)}" target="_blank" rel="noopener">Read it on GitHub ↗</a></p>` })
}
function closeViewer() {
  if (viewer.hidden) return
  viewer.classList.remove('open'); lenis.start(); html.classList.remove('locked')
  history.replaceState(null, '', location.pathname)
  setTimeout(() => { if (!viewer.classList.contains('open')) viewer.hidden = true }, 500)
  $(`.project[data-i="${vi}"] [data-open]`)?.focus({ preventScroll: true })
}
viewer.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) return closeViewer()
  const n = e.target.closest('[data-nav]'); if (n) return swapViewer(+n.dataset.nav)
  const t = e.target.closest('[data-img]'); if (t) showImg(+t.dataset.img)
})
function showImg(k) {
  const p = P[vi]; vimg = (k + p.images.length) % p.images.length
  $('.big-shot img', viewer).src = p.images[vimg].src
  $('#vcap').textContent = p.images[vimg].caption || ''
  $$('.thumb', viewer).forEach((b, j) => b.classList.toggle('on', j === vimg))
}
function swapViewer(d) {
  const s = $('.sheet', viewer); s.classList.add('swap')
  setTimeout(() => { openViewer(vi + d); $('.sheet', viewer).classList.add('swap'); requestAnimationFrame(() => requestAnimationFrame(() => $('.sheet', viewer).classList.remove('swap'))) }, 180)
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { setMenu(false); closeViewer() }
  if (!viewer.hidden && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) swapViewer(e.key === 'ArrowRight' ? 1 : -1)
})

// ── Astro lightbox: a photo fills the screen ───────────────────────────────
const box = document.createElement('div'); box.className = 'lightbox'; box.hidden = true
box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Photo')
box.innerHTML = '<img alt="" /><p class="lb-cap"></p><button class="close lb-close">Close <span>✕</span></button>'
document.body.append(box)
let li = -1
function showAstro(i) {
  li = (i + astro.length) % astro.length
  const a = astro[li]
  $('img', box).src = a.src; $('img', box).alt = a.caption || 'Astrophotograph'
  $('.lb-cap', box).textContent = `${pad(li + 1)} / ${pad(astro.length)}${a.caption ? '  |  ' + a.caption : ''}`
}
function openAstro(i) { showAstro(i); box.hidden = false; requestAnimationFrame(() => box.classList.add('open')); lenis.stop(); $('.lb-close', box).focus({ preventScroll: true }) }
function closeAstro() { if (box.hidden) return; box.classList.remove('open'); lenis.start(); setTimeout(() => { if (!box.classList.contains('open')) box.hidden = true }, 350) }
document.addEventListener('click', (e) => { const a = e.target.closest('[data-astro]'); if (a) openAstro(+a.dataset.astro) })
box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.lb-close')) closeAstro() })
addEventListener('keydown', (e) => {
  if (box.hidden) return
  if (e.key === 'Escape') closeAstro()
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') showAstro(li + (e.key === 'ArrowRight' ? 1 : -1))
})

// ── Clock ───────────────────────────────────────────────────────────────────
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: me.tz, hour: 'numeric', minute: '2-digit' })
const tick = () => { const s = fmt.format(new Date()); $('#clock').textContent = s; $$('[data-clock]').forEach((e) => (e.textContent = s)) }
tick(); setInterval(tick, 10000)

// ── Go ──────────────────────────────────────────────────────────────────────
addEventListener('resize', () => { if ((innerWidth < 760) !== flat) return location.reload(); measure() })
buildProjects([], true)
const ready = loadProjects().then(buildProjects).catch(() => buildProjects([])).then(() => {
  const h = decodeURIComponent(location.hash.slice(1)).toLowerCase()
  const i = P.findIndex((p) => p.name.toLowerCase() === h)
  if (i >= 0) { if (boot.on) { boot.t = B.end } openViewer(i) } // deep link: skip the show
})
if (flat) {
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setCurrent(e.target.id)), { rootMargin: '-45% 0px -50% 0px' })
  $$('.sec').forEach((s) => io.observe(s))
}
if (boot.on) { lenis.stop(); grid.style.opacity = 0; html.classList.add('booting') } else html.classList.add('booted')
Promise.all([document.fonts.ready, ready]).then(() => {
  measure(); requestAnimationFrame(raf)
  if (!boot.on) setTimeout(lightUp, reduce ? 0 : 120) // phones / reduced motion: just the name
})
