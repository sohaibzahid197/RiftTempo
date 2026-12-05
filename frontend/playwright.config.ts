import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  use: { baseURL: 'http://localhost:5187', viewport: { width: 1440, height: 900 }, acceptDownloads: true },
  webServer: { command: 'npx vite --port 5187 --strictPort --bypass-lock', port: 5187, reuseExistingServer: false },
  reporter: [['list']],
})
