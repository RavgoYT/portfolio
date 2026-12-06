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
