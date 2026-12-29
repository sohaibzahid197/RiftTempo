import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// "demo" mode builds the hosted demo from scripts/build_demo.py output, never from the full local data.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  ...(mode === 'demo' ? { base: './', publicDir: 'demo-public', build: { outDir: 'demo-dist', emptyOutDir: true } } : {}),
}))
