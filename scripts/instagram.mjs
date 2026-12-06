// Pulls your latest Instagram posts at build time: downloads the images into
// public/instagram/feed/ and writes src/instagram.json. The token stays on your
// machine / build server and never reaches the browser.
//
// Token: put IG_TOKEN=... in .env.local (git-ignored), or set it as an
// environment variable on your host. Each run also refreshes it, which pushes
// its 60-day expiry back; when run locally the fresh token is saved back to
// .env.local automatically. If the token is missing or dead, the last photos stay.
import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises'

const ROOT = new URL('../', import.meta.url)
const OUT = new URL('src/instagram.json', ROOT)
const DIR = new URL('public/instagram/feed/', ROOT)
const ENV = new URL('.env.local', ROOT)
const COUNT = 6

const envFile = await readFile(ENV, 'utf8').catch(() => '')
let token = process.env.IG_TOKEN || envFile.match(/^IG_TOKEN=(.+)$/m)?.[1]?.trim()

async function ig(path, params) {
  const u = new URL('https://graph.instagram.com/' + path)
  for (const [k, v] of Object.entries({ ...params, access_token: token })) u.searchParams.set(k, v)
  const r = await fetch(u, { signal: AbortSignal.timeout(15000) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error?.message || 'Instagram ' + r.status)
  return j
}

async function keepOld(why) {
  const prev = await readFile(OUT, 'utf8').catch(() => null)
  if (!prev) await writeFile(OUT, '[]\n')
  console.warn(`instagram: ${why}; ${prev ? `keeping the last ${JSON.parse(prev).length} photos` : 'no photos yet, section stays hidden'}`)
}

if (!token) {
  await keepOld('no IG_TOKEN set')
} else {
  try {
    // refresh first: extends the token another 60 days
    try {
      const r = await ig('refresh_access_token', { grant_type: 'ig_refresh_token' })
      const days = Math.round(r.expires_in / 86400)
      if (r.access_token && r.access_token !== token) {
        token = r.access_token
        if (!process.env.IG_TOKEN) await writeFile(ENV, envFile.replace(/^IG_TOKEN=.*$/m, 'IG_TOKEN=' + token))
        else console.warn('instagram: token was refreshed but IG_TOKEN comes from the environment; update it there')
      }
      console.log(`instagram: token good for ${days} more days`)
    } catch (e) { console.warn(`instagram: couldn't refresh token (${e.message})`) }

    const { data = [] } = await ig('me/media', { fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp', limit: COUNT * 2 })
    await mkdir(DIR, { recursive: true })
    const posts = []
    for (const m of data) {
      const src = m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url
      if (!src) continue
      const img = await fetch(src, { signal: AbortSignal.timeout(20000) })
      if (!img.ok) continue
      await writeFile(new URL(m.id + '.jpg', DIR), Buffer.from(await img.arrayBuffer()))
      posts.push({ id: m.id, src: `/instagram/feed/${m.id}.jpg`, caption: (m.caption || '').split('\n')[0].slice(0, 140), url: m.permalink, date: m.timestamp, video: m.media_type === 'VIDEO' })
      if (posts.length === COUNT) break
    }
    for (const f of await readdir(DIR)) if (!posts.some((p) => p.id + '.jpg' === f)) await unlink(new URL(f, DIR))
    await writeFile(OUT, JSON.stringify(posts, null, 1) + '\n')
    console.log(`instagram: ${posts.length} photos → public/instagram/feed/`)
  } catch (e) {
    await keepOld(e.message)
  }
}
