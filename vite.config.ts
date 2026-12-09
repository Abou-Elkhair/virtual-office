import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// BASE_PATH is set to '/virtual-office/' by the GitHub Pages workflow so asset
// URLs resolve under the repo subpath. Locally it stays './' so dev and preview work.
export default defineConfig({
  base: process.env.BASE_PATH || './',
  plugins: [react()],
  build: { outDir: 'dist', chunkSizeWarningLimit: 1200 },
})
