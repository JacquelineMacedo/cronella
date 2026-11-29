import { defineConfig } from '@playwright/test'

// Vídeo vertical para Reels: viewport mobile 540×960 com deviceScaleFactor 2 → 1080×1920 nítido.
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
    video: { mode: 'on', size: { width: 1080, height: 1920 } },
    screenshot: 'on',
    trace: 'retain-on-failure',
    launchOptions: {
      slowMo: film ? 250 : 0,
      executablePath: process.env.CHROME_PATH || undefined,
    },
  },
})
