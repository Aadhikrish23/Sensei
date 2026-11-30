import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The voice worker splits its model code into separate files.
  worker: { format: 'es' },
  // Prepared up front, or the dev server reloads the page on first use.
  optimizeDeps: { include: ['kokoro-js'] },
})
