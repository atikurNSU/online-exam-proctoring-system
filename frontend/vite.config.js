import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // In development the API runs on its own port. Online, both share one address.
    proxy: { '/api': 'http://localhost:5000' },
  },
})
