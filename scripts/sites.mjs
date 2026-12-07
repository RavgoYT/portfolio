// Finds live *.ravgo.dev sites and writes src/sites.json.
// Runs before every build (npm run build), or by hand: npm run sites
//
// How: every HTTPS certificate is logged publicly (Certificate Transparency),
// so crt.sh knows every subdomain that has ever had one. We keep the ones that
// still answer, and read each page's <title> and description.
import { writeFile, readFile } from 'node:fs/promises'
import { firstSites } from '../src/data.js'

const DOMAIN = 'ravgo.dev'
const OUT = new URL('../src/sites.json', import.meta.url)
const SKIP = /^(www|og|html-og|image-og|api|cdn|staging|dev|test)$/ // never list these

async function crt() {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(`https://crt.sh/?q=%25.${DOMAIN}&output=json`, { signal: AbortSignal.timeout(60000) })
      if (r.ok) return r
      throw new Error('crt.sh ' + r.status)
    } catch (e) { if (i >= 2) throw e; await new Promise((ok) => setTimeout(ok, 3000)) }
  }
}

async function names() {
  const r = await crt()
  const all = new Set((await r.json()).flatMap((c) => c.name_value.split('\n')).map((n) => n.trim().toLowerCase()))
  // one level only: foo.ravgo.dev, not *.ravgo.dev or og.colors.ravgo.dev
  return [...all].filter((n) => n.endsWith('.' + DOMAIN) && !n.includes('*') && n.split('.').length === DOMAIN.split('.').length + 1)
    .filter((n) => !SKIP.test(n.split('.')[0])).sort()
}

const pick = (html, re) => (html.match(re)?.[1] || '').replace(/\s+/g, ' ').trim()
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')

const abs = (u, base) => { try { return u ? new URL(unescape(u), base).href : '' } catch { return '' } }

async function probe(host) {
  try {
    const r = await fetch(`https://${host}/`, { redirect: 'follow', signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'ravgo.dev site check' } })
    if (!r.ok) return null
    const html = (await r.text()).slice(0, 200000)
    return {
      host, url: `https://${host}/`,
      title: unescape(pick(html, /<title[^>]*>([^<]*)<\/title>/i)),
      desc: unescape(pick(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) || pick(html, /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']*)["']/i)),
      image: abs(pick(html, /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i) || pick(html, /<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:image["']/i), r.url),
      checked: new Date().toISOString().slice(0, 10),
    }
  } catch { return null }
}

const prev = JSON.parse(await readFile(OUT, 'utf8').catch(() => '[]'))
let hosts
try { hosts = await names() } catch (e) {
  // crt.sh is flaky; fall back to re-checking the sites we already know about
  hosts = prev.map((p) => p.host)
  console.warn(`sites: crt.sh unavailable (${e.message}); re-checking ${hosts.length} known sites`)
}
// sites you pin are always checked, even before the certificate logs catch up
hosts = [...new Set([...firstSites.map((s) => `${s}.${DOMAIN}`), ...hosts])]
const live = (await Promise.all(hosts.map(probe))).filter(Boolean)
if (live.length || !prev.length) await writeFile(OUT, JSON.stringify(live, null, 2) + '\n')
console.log(`sites: ${live.length} live of ${hosts.length} found → src/sites.json`)
for (const h of hosts) console.log(`  ${live.some((l) => l.host === h) ? '✓' : '·'} ${h}`)
