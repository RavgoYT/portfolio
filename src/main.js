import Lenis from 'lenis'
import { me, socials, siteNotes, hiddenSites, extraSites, instagramLinks } from './data.js'
import found from './sites.json'
import feed from './instagram.json'
// pulled feed if the build has a token, otherwise your hand-picked photos
const dropped = Object.entries(import.meta.glob('/src/photos/*.webp', { eager: true, query: '?url', import: 'default' }))
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([path, src]) => { const f = path.split('/').pop(); const orig = Object.keys(instagramLinks).find((k) => k.replace(/\.[^.]+$/, '') === f.replace(/\.webp$/, '')); return { src, url: instagramLinks[orig] || socials.find((s) => s.k === 'Instagram')?.url || '#' } })
const insta = feed.length ? feed : dropped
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

const photo = me.photo
  ? `<img class="shot-img" src="${esc(me.photo)}" alt="Rav" />`
  : `<div class="shot-empty"><span>[ photo · me.jpg ]</span></div>`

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
  <h1 class="hero">Rav</h1>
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
const siteFolder = place(siteSec, folder('ravgo.dev', `<div class="site-grid">${sites.map((x) => `
    <a class="row link-row site" href="${esc(x.url)}" target="_blank" rel="noopener">
      <p class="row-k"><i class="live"></i>${esc(x.note)}</p><p class="big sm">${esc(x.host)}</p><span class="arr">↗</span>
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
    <div class="row pair"><div><p class="row-k">Updated</p>${big(ago(p.pushed), 34)}</div><div><p class="row-k">Stars</p>${big(p.stars, 34)}</div></div>
    <div class="actions">
      <button class="btn solid" data-open="${i}">Open folder <span>→</span></button>
      ${p.live ? ext(p.live, 'Site') : ''}
    </div>`, 'project', `<b class="tab-n">${pad(i + 1)}</b>`)
}

function buildProjects(list, loading = false) {
  P = list
  rail.innerHTML = ''; endSec.innerHTML = ''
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

  // Instagram: one more folder on the path, if the build pulled any photos
  let k = n - 1
  const ig = socials.find((s) => s.k === 'Instagram')
  if (insta.length) {
    k = n
    const { x, y, dx, dy } = pts[n]
    const it = place(endSec, folder('Instagram', `
      <div class="ig-grid">${insta.map((m) => `<a href="${esc(m.url)}" target="_blank" rel="noopener" title="${esc(m.caption)}"><img src="${esc(m.src)}" alt="${esc(m.caption || 'Instagram post')}" loading="lazy" />${m.video ? '<span class="ig-play">▶</span>' : ''}</a>`).join('')}</div>
      ${row('Off the clock', big(esc(ig?.v || 'Instagram'), 34))}
      ${ig?.url ? `<div class="actions">${ext(ig.url, 'Follow', 'btn solid')}</div>` : ''}`, 'insta', `<b class="tab-n">${pad(insta.length)}</b>`),
      { x: x - 200, y, w: 400, from: [dx * 0.4, dy * 0.25], rot: dx < 0 ? -1.2 : 1.2, center: true })
    stops.push({ x, y, sec: 'say', label: 'Instagram', anchor: it })
  }

  // The end: one more step along the path
  const last = pts[k], nxt = pts[k + 1]
  const ex = last.x + (nxt.x - last.x) * 1.5, ey = last.y + (nxt.y - last.y) * 1.1
  const end = place(endSec, `
    <p class="kicker">That's the tour</p>
    <h2 class="display xl">Say hi.</h2>
    ${email ? `<a class="mail" href="${esc(email.url)}">${esc(email.v)}</a>` : ''}
    <div class="end-links">${visibleSocials.filter((x) => x !== email).map((x) => x.url ? ext(x.url, esc(x.k), 'chip') : `<button class="chip" data-copy="${esc(x.copy)}" data-what="${esc(x.k)}">${esc(x.k)} <span>⧉</span></button>`).join('')}</div>
    <p class="foot">© ${new Date().getFullYear()} Rav · Made in Seattle</p>`,
    { x: ex - 400, y: ey, w: 800, from: [(nxt.x - last.x) * 0.3, (nxt.y - last.y) * 0.2], cls: 'item type center', center: true })
  stops.push({ x: ex, y: ey, sec: 'say', label: 'Say hi', anchor: end })

  measure()
}

function flip(card, p, step) {
  const i = (+card.dataset.img || 0) + step, n = p.images.length, k = ((i % n) + n) % n
  card.dataset.img = k
  const img = $('.shot-img', card)
  img.classList.add('swap')
  setTimeout(() => { img.src = p.images[k].src; $('.cap', card).textContent = p.images[k].caption || ''; img.classList.remove('swap') }, 160)
}

// Centers of items depend on their rendered height.
function measure() {
  for (const it of items) { it.h = it.el.offsetHeight; if (it.center) { it.y0 ??= it.y; it.y = it.y0 - it.h / 2; it.el.style.top = it.y + 'px' } }
  for (const s of stops) if (s.anchor) { s.x = s.anchor.x + s.anchor.w / 2; s.y = s.anchor.y + s.anchor.h / 2 + (s.oy || 0) }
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
const t0 = performance.now()
function frame(y, now) {
  const vw = innerWidth, vh = innerHeight
  let x = 0, yy = 0, near = stops[0]
  if (segs.length) {
    const g = segs.find((s) => y < s.y1) || segs[segs.length - 1]
    const t = dwell(clamp((y - g.y0) / (g.y1 - g.y0)))
    x = lerp(g.a.x, g.b.x, t); yy = lerp(g.a.y, g.b.y, t); near = t < 0.5 ? g.a : g.b
  }
  cam.x = x; cam.y = yy
  const z = clamp(Math.min(vw / 1440, vh / 880), 0.58, 1.12)
  const ox = vw / 2 - x * z, oy = vh / 2 - yy * z
  world.style.transform = `translate3d(${ox}px, ${oy}px, 0) scale(${z})`
  grid.style.backgroundPosition = `${ox}px ${oy}px`
  const g1 = 48 * z + 'px', g2 = 240 * z + 'px'
  grid.style.backgroundSize = `${g1} ${g1}, ${g1} ${g1}, ${g2} ${g2}, ${g2} ${g2}`

  for (const it of items) {
    const cx = it.x + it.w / 2, cy = it.y + (it.h || 300) / 2
    const sx = (cx - x) * z, sy = (cy - yy) * z
    let k = smooth(1.5, 0.72, Math.hypot(sx / (vw * 0.6), sy / (vh * 0.6)))
    if (it.boot >= 0) k = Math.min(k, reduce ? 1 : smooth(0, 1, (now - t0 - 150 - it.boot * 140) / 1000))
    const px = -(cx - x) * it.depth, py = -(cy - yy) * it.depth
    const r = (1 - k) * (it.rot || 1.5) * 4
    it.el.style.transform = `translate3d(${it.from[0] * (1 - k) + px}px, ${it.from[1] * (1 - k) + py}px, 0) rotate(${r}deg)`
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
const chapters = [['intro', 'Hi'], ['sites', 'Live sites'], ['projects', 'Projects'], ['say', 'Say hi']]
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
            <p class="cap" id="vcap">${esc(p.images[0].caption || '')}</p>
            ${p.images.length > 1 ? `<div class="thumbs">${p.images.map((m, k) => `<button class="thumb${k ? '' : ' on'}" data-img="${k}"><img src="${esc(m.src)}" alt="" /></button>`).join('')}</div>` : ''}
          </div>
          <div class="info">
            ${row('Project', big(esc(p.title), flat ? Math.floor(Math.min(nameSize(p.title) + 12, (innerWidth - 60) / (p.title.length * 0.54))) : nameSize(p.title) + 12))}
            ${p.blurb ? `<p class="txt lg">${esc(p.blurb)}</p>` : ''}
            <div class="actions">
              ${p.live ? ext(p.live, 'Open site', 'btn solid') : ''}
              ${ext(p.url, 'View code')}
            </div>
            <div class="row pair"><div><p class="row-k">Language</p>${big(esc(p.lang || '—'), 34)}</div><div><p class="row-k">Stars</p>${big(p.stars, 34)}</div></div>
            <div class="row pair"><div><p class="row-k">Started</p>${big(new Date(p.created).getFullYear(), 34)}</div><div><p class="row-k">Last push</p>${big(ago(p.pushed), 34)}</div></div>
            ${p.topics.length ? row('Topics', `<p class="topics">${p.topics.map((t) => `<span>${esc(t)}</span>`).join('')}</p>`) : ''}
          </div>
        </div>
        <section class="readme">
          <p class="row-k">Readme</p>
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

// ── Clock ───────────────────────────────────────────────────────────────────
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: me.tz, hour: 'numeric', minute: '2-digit' })
const tick = () => { const s = fmt.format(new Date()); $('#clock').textContent = s; $$('[data-clock]').forEach((e) => (e.textContent = s)) }
tick(); setInterval(tick, 10000)

// ── Go ──────────────────────────────────────────────────────────────────────
addEventListener('resize', () => { if ((innerWidth < 760) !== flat) return location.reload(); measure() })
buildProjects([], true)
loadProjects().then(buildProjects).catch(() => buildProjects([])).then(() => {
  const h = decodeURIComponent(location.hash.slice(1)).toLowerCase()
  const i = P.findIndex((p) => p.name.toLowerCase() === h)
  if (i >= 0) openViewer(i)
})
if (flat) {
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setCurrent(e.target.id)), { rootMargin: '-45% 0px -50% 0px' })
  $$('.sec').forEach((s) => io.observe(s))
}
document.fonts.ready.then(() => { measure(); requestAnimationFrame(raf) })
