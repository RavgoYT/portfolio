// ravgo.dev/resume: the resume as a sheet of paper on the graph paper.
// The sheet is the real HTML resume (public/doc/resume.html, published by
// scripts/resume.mjs) at true letter size, scaled to fit the screen.
import './style.css'
import './resume.css'

const $ = (s) => document.querySelector(s)
const stage = $('#stage'), sheet = $('#sheet'), doc = $('#doc')
const W = 816, H = 1056 // 8.5 × 11 in at 96 px/in

function fit() {
  const k = Math.min(1, stage.clientWidth / W)
  sheet.style.setProperty('--k', k)
  stage.style.height = H * k + 'px'
}
new ResizeObserver(fit).observe(stage)
fit()

// the sheet rises in once the resume (and its fonts) have loaded
const show = () => requestAnimationFrame(() => sheet.classList.add('in'))
doc.addEventListener('load', show)
if (doc.contentDocument?.readyState === 'complete') show()
setTimeout(show, 2500) // never leave it hidden

// "Updated" date, and cache-busting so a new version always shows
fetch('/doc/resume.json', { cache: 'no-cache' }).then((r) => r.json()).then((m) => {
  if (m.updated) $('#updated').textContent = 'Updated ' + new Date(m.updated).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  if (m.hash) {
    const v = '?v=' + m.hash
    if (!doc.src.includes(v)) doc.src = '/doc/resume.html' + v
    $('#pdf').href = $('#open').href = (m.pdf || '/doc/Ravnoor_Ghuman_Resume.pdf') + v
  }
}).catch(() => {})

// Ctrl/Cmd+P prints the resume, not this page
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') { e.preventDefault(); doc.contentWindow.print() }
})
