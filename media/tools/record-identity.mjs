// Take 01: identidade visual (página /marca com logo, paleta e tipografia) + landing pronta.
// Captura real do app rodando (vite preview ou stack Docker). Uso: BASE_URL=http://localhost:4173 node record-identity.mjs
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startScreencast } from '../../apps/web/e2e/screencast.ts'

const here = dirname(fileURLToPath(import.meta.url))
const out = resolve(here, '../takes')
const base = process.env.BASE_URL ?? 'http://localhost:4173'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] })
const context = await browser.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2, locale: 'pt-BR' })
const page = await context.newPage()

const smoothScroll = (y, ms) => page.evaluate(([y, ms]) => new Promise((done) => {
  const from = window.scrollY, start = performance.now()
  const step = (now) => {
    const p = Math.min(1, (now - start) / ms), ease = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2
    window.scrollTo(0, from + (y - from) * ease)
    p < 1 ? requestAnimationFrame(step) : done()
  }
  requestAnimationFrame(step)
}), [y, ms])

await page.goto(`${base}/marca`, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
const target = resolve(out, '01-identidade.mp4')
const stop = await startScreencast(page, target)
await page.waitForTimeout(1500)
await smoothScroll(560, 1400); await page.waitForTimeout(1300)       // paleta
await smoothScroll(1100, 1200); await page.waitForTimeout(1200)      // tipografia e componentes
await page.goto(base + '/', { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
await page.waitForTimeout(1800)                                       // hero da landing
await smoothScroll(640, 1500); await page.waitForTimeout(1200)       // card do cronograma
console.log('✓', await stop())
await browser.close()
