import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  envPrefix: ['VITE_', 'DEV_'],
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/tiktok': 'http://127.0.0.1:3000',
      '/race': {
        target: 'http://127.0.0.1:3000',
        ws: true,
      },
    },
  },
})
