import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // on GitHub Pages the site lives under /ai-case-review/; locally it stays at the root
  base: process.env.BASE_PATH ?? '/',
  // lets the dev server open through an ngrok link (to check it on a phone)
  server: { allowedHosts: ['.ngrok.pro', '.ngrok-free.app'] },
})
