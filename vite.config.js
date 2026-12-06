import { defineConfig } from 'vite'

// two pages: the main site and the unlisted /work briefing page
export default defineConfig({
  build: {
    rollupOptions: {
      input: { main: 'index.html', work: 'work/index.html' },
    },
  },
})
