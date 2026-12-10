import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  root: resolve(__dirname),
  plugins: [react()],
  resolve: {
    alias: {
      '@uifusion/kit': resolve(__dirname, '../../skills/uifusion/kit'),
    },
  },
  server: {
    host: '127.0.0.1',
    strictPort: false,
  },
})
