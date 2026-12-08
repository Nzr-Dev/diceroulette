import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.E2E_PORT ?? 3200)

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // El servidor de desarrollo compila las páginas en la primera visita, lo que puede tardar un poco.
  timeout: 60_000,
  expect: { timeout: 20_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'on-first-retry',
    // PW_CHANNEL=chrome usa Chrome, que ya está instalado, así que no hay que descargar nada.
    channel: process.env.PW_CHANNEL || undefined,
  },
  // Primero el teléfono: es una aplicación móvil.
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'] } }],
  // En CI: compila la aplicación y sirve la versión de producción (la misma que se publica en Vercel).
  // En tu equipo: el servidor de desarrollo habitual, que no necesita compilación.
  webServer: {
    command: process.env.CI ? 'pnpm build && node .output/server/index.mjs' : `pnpm exec nuxt dev --port ${port}`,
    env: { PORT: String(port) },
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
    timeout: 300_000,
  },
})
