import { defineConfig } from 'vite'

// /work → /work/, /resume → /resume/ (without the slash, the dev server would hand back the main page)
const slash = (req, res, next) => {
  const m = req.url.match(/^\/(work|resume)(\?.*)?$/)
  if (!m) return next()
  res.statusCode = 301
  res.setHeader('Location', '/' + m[1] + '/' + (m[2] || ''))
  res.end()
}

// three pages: the main site, the unlisted /work briefing page, and /resume
export default defineConfig({
  plugins: [{
    name: 'work-trailing-slash',
    configureServer: (server) => { server.middlewares.use(slash) },
    configurePreviewServer: (server) => { server.middlewares.use(slash) },
  }],
  build: {
    rollupOptions: {
      input: { main: 'index.html', work: 'work/index.html', resume: 'resume/index.html' },
    },
  },
})
