import { defineConfig } from 'vite'

// /work → /work/ (without the slash, the dev server would hand back the main page)
const slash = (req, res, next) => {
  const m = req.url.match(/^\/work(\?.*)?$/)
  if (!m) return next()
  res.statusCode = 301
  res.setHeader('Location', '/work/' + (m[1] || ''))
  res.end()
}

// two pages: the main site and the unlisted /work briefing page
export default defineConfig({
  plugins: [{
    name: 'work-trailing-slash',
    configureServer: (server) => { server.middlewares.use(slash) },
    configurePreviewServer: (server) => { server.middlewares.use(slash) },
  }],
  build: {
    rollupOptions: {
      input: { main: 'index.html', work: 'work/index.html' },
    },
  },
})
