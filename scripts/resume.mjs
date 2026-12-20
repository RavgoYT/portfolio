// Copies your resume into the site for ravgo.dev/resume, straight from the
// HTML file you already edit: public/doc/resume.html, plus a PDF printed with
// Chrome. Local only; it doesn't commit or push anything. Nothing happens if
// the resume didn't change.
//
//   npm run resume
//
// Where your resume lives: RESUME_SRC=... in .env.local (git-ignored).
// The site and this repo are public, so the phone number is taken out of the
// web copy and the PDF. To keep it, set RESUME_PHONE=keep.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { socials } from '../src/data.js'

const ROOT = fileURLToPath(new URL('../', import.meta.url))
const env = await readFile(ROOT + '.env.local', 'utf8').catch(() => '')
const conf = (k) => process.env[k] || env.match(new RegExp(`^${k}=(.+)$`, 'm'))?.[1]?.trim()
const SRC = conf('RESUME_SRC')
const OUT = ROOT + 'public/doc/'
const NAME = 'Ravnoor_Ghuman_Resume'

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find(existsSync)

export async function publish() {
  if (!SRC) throw new Error('Set RESUME_SRC=<path to your resume .html> in .env.local')
  let html = await readFile(SRC, 'utf8')
  if (conf('RESUME_PHONE') !== 'keep') {
    // empty the phone's cell (keeps the contact grid's shape)
    html = html.replace(/(<span[^>]*>)\s*(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\s*(<\/span>)/g, '$1$2')
  }
  // the site's public address (an alias) stands in for any personal email
  const site = socials.find((s) => s.k === 'Email')?.v
  if (site) html = html.replace(/[\w.+-]+@(?:gmail|outlook|hotmail|yahoo|icloud|proton)\.[a-z.]+/gi, site)
  // links inside the page open in a new tab rather than inside the viewer
  html = html.replace(/<head>/i, '<head>\n<base target="_blank">')

  const hash = createHash('sha1').update(html).digest('hex').slice(0, 10)
  const meta = JSON.parse(await readFile(OUT + 'resume.json', 'utf8').catch(() => '{}'))
  if (meta.hash === hash && existsSync(OUT + NAME + '.pdf')) { console.log('resume: no changes'); return false }

  await mkdir(OUT, { recursive: true })
  await writeFile(OUT + 'resume.html', html)
  if (!CHROME) throw new Error('Chrome not found; needed to print the PDF')
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--run-all-compositor-stages-before-draw',
    '--virtual-time-budget=8000', `--user-data-dir=${ROOT}node_modules/.cache/resume-chrome`,
    `--print-to-pdf=${OUT + NAME}.pdf`, 'file:///' + (OUT + 'resume.html').replace(/\\/g, '/'),
  ], { stdio: 'ignore' })
  await writeFile(OUT + 'resume.json', JSON.stringify({ hash, updated: new Date().toISOString(), pdf: `/doc/${NAME}.pdf` }, null, 1) + '\n')
  console.log('resume: updated public/doc/')
  return true
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await publish().catch((e) => { console.error('resume:', e.message); process.exitCode = 1 })
}
