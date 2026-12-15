import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // The browser talks only to :5173 and Vite passes /api on to Express, so there is no CORS in dev.
    proxy: { '/api': 'http://localhost:4000' },
    fs: { allow: ['..'] }, // the Research page reads results/summary.json
  },
  build: { chunkSizeWarningLimit: 900 },
})
