import { defineConfig } from '@playwright/test'

// Tests the hosted demo build: npm run demo && npm run test:demo
export default defineConfig({
  testDir: './e2e-demo',
  timeout: 30_000,
  use: { baseURL: 'http://localhost:5188', acceptDownloads: true, channel: process.env.PW_CHANNEL },
  webServer: { command: 'npx vite preview --mode demo --port 5188 --strictPort', port: 5188, reuseExistingServer: false },
  reporter: [['list']],
})
