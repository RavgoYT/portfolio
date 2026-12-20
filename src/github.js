// Public repos, merged with the overrides in data.js.
// Normally read from src/github.json, a snapshot taken at build time
// (scripts/github.mjs), so visitors make no GitHub API calls at all.
// If there's no snapshot yet, it falls back to asking GitHub live.
import { me, projects, pinned, hidden, showTopic, showcase } from './data.js'
import found from './sites.json'
import snap from './github.json'

const low = (s) => s.toLowerCase()
const pins = pinned.map(low), hide = new Set(hidden.map(low))
const extra = Object.fromEntries(Object.entries(projects).map(([k, v]) => [low(k), v]))
const siteImage = Object.fromEntries(found.filter((s) => s.image).map((s) => [s.host, s.image]))

function cached(key, ttlMin, get) {
  try {
    const c = JSON.parse(sessionStorage.getItem(key) || 'null')
    if (c && Date.now() - c.at < ttlMin * 6e4) return Promise.resolve(c.v)
  } catch {}
  return get().then((v) => { try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), v })) } catch {} return v })
}

// Images in a README, in order, skipping badges. Read from raw.githubusercontent.com,
// which has no API rate limit.
const BADGE = /shields\.io|badge|\/workflows\/|travis-ci|codecov|forthebadge|\.svg(\?|$)/i
async function readmeImages(x) {
  return cached('gh-img-' + x.name, 60, async () => {
    const raw = `https://raw.githubusercontent.com/${me.github}/${x.name}/${x.branch}/`
    let md = ''
    for (const f of ['README.md', 'readme.md', 'Readme.md']) {
      const r = await fetch(raw + f, { signal: AbortSignal.timeout(6000) }).catch(() => null)
      if (r?.ok) { md = await r.text(); break }
    }
    const out = []
    for (const m of md.matchAll(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)|<img[^>]*?src=["']([^"']+)["'][^>]*?(?:alt=["']([^"']*)["'])?/gi)) {
      let src = m[2] || m[3], alt = m[1] ?? m[4] ?? ''
      if (!src || BADGE.test(src)) continue
      src = src.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\/(.+?)(\?raw=true)?$/, 'https://raw.githubusercontent.com/$1/$2')
      if (!/^(https?:|data:)/.test(src)) src = raw + src.replace(/^\.?\//, '')
      out.push({ src, caption: /^(image|img|screenshot|)$/i.test(alt.trim()) ? '' : alt.trim() })
    }
    return out
  }).catch(() => [])
}

export async function loadProjects() {
  const raw = snap.repos.length ? snap.repos : await cached('gh-repos', 30, async () => {
    const r = await fetch(`https://api.github.com/users/${me.github}/repos?per_page=100&sort=pushed`, { signal: AbortSignal.timeout(8000) })
    if (!r.ok) throw new Error('GitHub ' + r.status)
    return (await r.json()).map((x) => ({
      name: x.name, desc: x.description, lang: x.language, stars: x.stargazers_count, fork: x.fork,
      pushed: x.pushed_at, created: x.created_at, url: x.html_url, home: x.homepage, topics: x.topics || [], branch: x.default_branch,
    }))
  })
  // Opt-in by topic once any repo is tagged; otherwise everything minus `hidden`.
  const tagged = raw.filter((x) => x.topics.includes(showTopic))
  const list = (tagged.length ? tagged : raw.filter((x) => !x.fork)).filter((x) => !hide.has(low(x.name)))
  const handmade = showcase.map((s) => ({
    name: s.name, title: s.title || s.name, blurb: s.blurb || '', lang: s.lang || '', live: s.live || '', liveLabel: s.liveLabel, url: '',
    pushed: s.updated, created: s.started, topics: s.tags || [], facts: s.facts || [], showcase: true,
    images: s.images.map((i) => (typeof i === 'string' ? { src: i } : i)),
    readme: (s.about || []).map((t) => `<p>${String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</p>`).join(''),
  }))
  return Promise.all([...handmade, ...list.map(async (x) => {
    const o = extra[low(x.name)] || {}
    let imgs = (o.images || []).map((i) => (typeof i === 'string' ? { src: i } : i))
    const live = o.live ?? (x.home || '')
    if (!imgs.length) imgs = x.readmeImages || await readmeImages(x)
    if (!imgs.length) { try { const s = siteImage[new URL(live).host]; if (s) imgs = [{ src: s, caption: 'Live site' }] } catch {} }
    if (!imgs.length) imgs = [{ src: `https://opengraph.githubassets.com/1/${me.github}/${x.name}`, caption: 'GitHub preview', og: true }]
    return {
      ...x,
      title: o.title || x.name.replace(/([a-z])([A-Z])/g, '$1 $2'),
      blurb: o.blurb || (x.desc && x.desc !== 'tbd' ? x.desc.trim() : ''),
      live, images: imgs,
    }
  })]).then((ps) => ps.sort((a, b) => {
    const pa = pins.indexOf(low(a.name)), pb = pins.indexOf(low(b.name))
    if (pa !== pb) return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb)
    return new Date(b.pushed) - new Date(a.pushed)
  }))
}

// README rendered to HTML by GitHub itself; relative images point back at the repo.
export function loadReadme(p) {
  if (p.showcase) return Promise.resolve(p.readme) // hand-written in data.js, already escaped; nothing to fetch or cache
  return cached('gh-readme-' + p.name, 60, async () => {
    let html = p.readme
    if (html === undefined) {
      const r = await fetch(`https://api.github.com/repos/${me.github}/${p.name}/readme`, {
        headers: { Accept: 'application/vnd.github.html+json' }, signal: AbortSignal.timeout(8000),
      })
      if (r.status === 404) return ''
      if (!r.ok) throw new Error('GitHub ' + r.status)
      html = await r.text()
    }
    if (!html) return ''
    const doc = new DOMParser().parseFromString(html, 'text/html')
    doc.querySelectorAll('script, style, iframe, object, embed, form').forEach((e) => e.remove())
    doc.querySelectorAll('*').forEach((e) => [...e.attributes].forEach((a) => /^on/i.test(a.name) && e.removeAttribute(a.name)))
    const base = `https://raw.githubusercontent.com/${me.github}/${p.name}/${p.branch || 'main'}/`
    doc.querySelectorAll('img[src]').forEach((i) => {
      const s = i.getAttribute('src'); if (!/^(https?:|data:)/.test(s)) i.src = base + s.replace(/^\.?\//, '')
      i.loading = 'lazy'
    })
    doc.querySelectorAll('a[href]').forEach((a) => {
      const h = a.getAttribute('href')
      if (/^javascript:/i.test(h)) a.removeAttribute('href')
      else if (!/^(https?:|mailto:|#)/.test(h)) a.href = `${p.url}/blob/${p.branch || 'main'}/${h.replace(/^\.?\//, '')}`
      a.target = '_blank'; a.rel = 'noopener'
    })
    return doc.body.innerHTML
  })
}

export const ago = (iso) => {
  const d = (Date.now() - new Date(iso)) / 864e5
  return d < 1 ? 'Today' : d < 2 ? 'Yesterday' : d < 30 ? `${Math.floor(d)}d ago` : d < 365 ? `${Math.floor(d / 30)}mo ago` : `${Math.floor(d / 365)}y ago`
}
