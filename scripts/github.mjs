// Snapshots your public repos into src/github.json so visitors never call the
// GitHub API themselves (faster, and no rate limit). Runs before every build,
// or by hand: npm run github
// Optional: set GITHUB_TOKEN for a higher limit (5,000/hr instead of 60/hr).
import { writeFile, readFile } from 'node:fs/promises'
import { me, hidden } from '../src/data.js'

const OUT = new URL('../src/github.json', import.meta.url)
const H = { 'user-agent': 'ravgo.dev build', ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) }
const hide = new Set(hidden.map((s) => s.toLowerCase()))

async function api(path, accept = 'application/vnd.github+json') {
  const r = await fetch('https://api.github.com' + path, { headers: { ...H, accept }, signal: AbortSignal.timeout(15000) })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`GitHub ${r.status} on ${path}`)
  return accept.includes('html') ? r.text() : r.json()
}

// Images in a README, in order, skipping badges.
const BADGE = /shields\.io|badge|\/workflows\/|travis-ci|codecov|forthebadge|\.svg(\?|$)/i
async function readmeImages(x) {
  const raw = `https://raw.githubusercontent.com/${me.github}/${x.name}/${x.default_branch}/`
  let md = ''
  for (const f of ['README.md', 'readme.md', 'Readme.md']) {
    const r = await fetch(raw + f, { signal: AbortSignal.timeout(10000) }).catch(() => null)
    if (r?.ok) { md = await r.text(); break }
  }
  const out = []
  for (const m of md.matchAll(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)|<img\b[^>]*?\bsrc=["']([^"']+)["'][^>]*?(?:\balt=["']([^"']*)["'])?/gi)) {
    let src = m[2] || m[3]; const alt = (m[1] ?? m[4] ?? '').trim()
    if (!src || BADGE.test(src)) continue
    src = src.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\/(.+?)(\?raw=true)?$/, 'https://raw.githubusercontent.com/$1/$2')
    if (!/^(https?:|data:)/.test(src)) src = raw + src.replace(/^\.?\//, '')
    out.push({ src, caption: /^(image|img|screenshot|)$/i.test(alt) ? '' : alt })
  }
  return { md: !!md, images: out }
}

try {
  const list = (await api(`/users/${me.github}/repos?per_page=100&sort=pushed`)).filter((x) => !x.fork && !hide.has(x.name.toLowerCase()))
  const repos = []
  for (const x of list) {
    const r = await readmeImages(x)
    // GitHub renders the README to HTML for us; only ask when there is one
    const readme = r.md ? (await api(`/repos/${me.github}/${x.name}/readme`, 'application/vnd.github.html+json')) || '' : ''
    repos.push({
      name: x.name, desc: x.description, lang: x.language, stars: x.stargazers_count,
      pushed: x.pushed_at, created: x.created_at, url: x.html_url, home: x.homepage,
      topics: x.topics || [], branch: x.default_branch, readmeImages: r.images, readme,
    })
  }
  await writeFile(OUT, JSON.stringify({ at: new Date().toISOString(), repos }, null, 1) + '\n')
  console.log(`github: ${repos.length} repos → src/github.json`)
} catch (e) {
  const prev = await readFile(OUT, 'utf8').catch(() => null)
  if (!prev) await writeFile(OUT, JSON.stringify({ at: null, repos: [] }) + '\n')
  console.warn(`github: couldn't refresh (${e.message}); ${prev ? 'keeping the last snapshot' : 'no snapshot yet, the page will fetch live'}`)
}
