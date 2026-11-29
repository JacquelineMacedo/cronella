import { defineConfig } from '@playwright/test'

// Viewport mobile 540×960 com deviceScaleFactor 2. Os takes nítidos em 1080×1920 saem do
// screencast do DevTools (e2e/screencast.ts); o vídeo do Playwright (540×960) fica de reserva.
// FILM=1 desacelera as ações para o vídeo ficar acompanhável.
const film = process.env.FILM === '1'

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  timeout: film ? 120_000 : 30_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    viewport: { width: 540, height: 960 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    video: { mode: 'on', size: { width: 540, height: 960 } },
    screenshot: 'on',
    trace: 'retain-on-failure',
    launchOptions: {
      slowMo: film ? 250 : 0,
      executablePath: process.env.CHROME_PATH || undefined,
    },
  },
})
