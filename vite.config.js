import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite injects the React Refresh preamble in development only.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'local-react-refresh',
      apply: 'serve',
      transformIndexHtml: {
        order: 'pre',
        handler: (html) => html.replace(/<meta\s+http-equiv="Content-Security-Policy"[^>]*>/, ''),
      },
    },
  ],
})
