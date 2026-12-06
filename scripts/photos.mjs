// Shrinks the photos you drop into  instagram/  into web-sized copies in
// src/photos/ (1200px WebP, a few hundred KB each instead of 20-45 MB).
// The originals stay on your machine (git-ignored); the small copies are what
// gets committed and shipped. Runs before `npm run dev` and every build.
import { readdir, mkdir, stat, unlink } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const SRC = new URL('../instagram/', import.meta.url)
const OUT = new URL('../src/photos/', import.meta.url)
const WIDTH = 1200
const IMG = /\.(jpe?g|png|webp|avif|tiff?|heic)$/i

const files = await readdir(SRC).catch(() => null)
if (!files) {
  // e.g. on a build server, where the originals don't exist: keep what's committed
  console.log('photos: no instagram/ folder here, keeping src/photos as is')
  process.exit(0)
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
  await sharp(fileURLToPath(src)).rotate().resize({ width: WIDTH, withoutEnlargement: true }).webp({ quality: 80 }).toFile(fileURLToPath(out))
  made++
}
// a photo you removed from instagram/ disappears from the site too
for (const f of await readdir(OUT)) if (!want.has(f)) await unlink(new URL(f, OUT))
console.log(`photos: ${want.size} in the grid${made ? `, ${made} resized` : ''}`)
