import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.E2E_PORT ?? 3200)

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // The dev server compiles pages on first visit, which can take a while.
  timeout: 60_000,
  expect: { timeout: 20_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'on-first-retry',
    // PW_CHANNEL=chrome uses the Chrome that is already installed, so nothing has to be downloaded.
    channel: process.env.PW_CHANNEL || undefined,
  },
  // Phone first: this is a mobile app.
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'] } }],
  // In CI: build the app and serve the production version (the same thing that goes to Vercel).
  // On your computer: the normal dev server, which needs no build.
  webServer: {
    command: process.env.CI ? 'pnpm build && node .output/server/index.mjs' : `pnpm exec nuxt dev --port ${port}`,
    env: { PORT: String(port) },
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
    timeout: 300_000,
  },
})
