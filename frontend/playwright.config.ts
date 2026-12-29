import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  // Rewrites the committed README images, so it only runs on request: SCREENSHOTS=1 npx playwright test screenshots
  testIgnore: process.env.SCREENSHOTS ? [] : ['**/screenshots.spec.ts'],
  timeout: 60_000,
  use: { baseURL: 'http://localhost:5187', viewport: { width: 1440, height: 900 }, acceptDownloads: true, channel: process.env.PW_CHANNEL }, // PW_CHANNEL=chrome uses installed Chrome
  webServer: { command: 'npx vite --port 5187 --strictPort --bypass-lock', port: 5187, reuseExistingServer: false },
  reporter: [['list']],
})
