// Shrinks the photos you drop in into web-sized copies:
//   instagram/  →  src/photos/  (1200px WebP, the Instagram grid)
//   astro/      →  src/astro/   (2400px WebP, the Astrophotography folder)
// A 45 MB camera file becomes a few hundred KB. The originals stay on your
// machine (git-ignored); the small copies are what gets committed and shipped.
// Camera metadata (GPS included) is stripped. Runs before `npm run dev` and
// every build, and only redoes photos that changed.
import { readdir, mkdir, stat, unlink, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const IMG = /\.(jpe?g|png|webp|avif|tiff?|heic)$/i
const jobs = [
  { from: 'instagram', to: 'src/photos', width: 1200, quality: 80 },
  { from: 'astro', to: 'src/astro', width: 2400, quality: 86, sizes: 'src/astro.json' }, // sizes: each photo's shape, so the page can frame it exactly
]

for (const job of jobs) {
  const SRC = new URL(`../${job.from}/`, import.meta.url)
  const OUT = new URL(`../${job.to}/`, import.meta.url)
  const files = await readdir(SRC).catch(() => null)
  // On a build server (Cloudflare, GitHub Actions) the folder only holds its
  // .gitkeep, since the originals never leave your machine. Treat that as
  // "nothing to do" and keep what's committed; syncing would delete every photo.
  if (!files?.some((f) => IMG.test(f))) {
    console.log(`photos: no originals in ${job.from}/ here, keeping ${job.to} as is`)
    continue
  }
  await mkdir(OUT, { recursive: true })
  const want = new Set()
  let made = 0
  for (const f of files.filter((f) => IMG.test(f))) {
    const name = f.replace(/\.[^.]+$/, '') + '.webp'
    want.add(name)
    const src = new URL(f, SRC), out = new URL(name, OUT)
    const [a, b] = await Promise.all([stat(src), stat(out).catch(() => null)])
    if (b && b.mtimeMs >= a.mtimeMs) continue // already up to date
    await sharp(fileURLToPath(src)).rotate().resize({ width: job.width, withoutEnlargement: true }).webp({ quality: job.quality }).toFile(fileURLToPath(out))
    made++
  }
  // a photo you removed from the folder disappears from the site too
  for (const f of await readdir(OUT)) if (!want.has(f)) await unlink(new URL(f, OUT))
  if (job.sizes) {
    const sizes = {}
    for (const f of [...want].sort()) { const m = await sharp(fileURLToPath(new URL(f, OUT))).metadata(); sizes[f] = [m.width, m.height] }
    await writeFile(new URL(`../${job.sizes}`, import.meta.url), JSON.stringify(sizes, null, 1) + '\n')
  }
  console.log(`photos: ${job.from}/ → ${want.size} on the site${made ? `, ${made} resized` : ''}`)
}
