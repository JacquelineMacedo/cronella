// Take 10 (SIMULAÇÃO): a Cronella "publicada", aberta num navegador de celular genérico.
// O app é o build real de prévia (apps/web/dist-previa), sem servidor; o endereço é ilustrativo.
// Uso: DOMAIN=cronella.com.br PHOTO=/caminho/foto.jpg NAME="Máscara Hidratante" node record-sim.mjs
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startScreencast } from '../../apps/web/e2e/screencast.ts'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')
const out = resolve(root, 'media/takes')
mkdirSync(out, { recursive: true })

const DOMAIN = process.env.DOMAIN ?? 'cronella.com.br'
const PHOTO = process.env.PHOTO ?? resolve(root, 'apps/web/e2e/fixtures/pote-mascara-ilustracao.png')
const NAME = process.env.NAME ?? 'Máscara Hidratante'
const SUFFIX = process.env.SUFFIX ?? ''
const NOBAR = process.env.NOBAR === '1' // sem moldura nem endereço: só o app em tela cheia
const app = `/@fs${root}/apps/web/dist-previa/index.html`

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] })
const context = await browser.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR' })
const page = await context.newPage()
const beat = (ms) => page.waitForTimeout(ms)
let f, target, stop
if (NOBAR) {
  await page.goto(`http://localhost:5199${app}`)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  f = page
  await f.getByRole('heading', { level: 1 }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  target = resolve(out, `10-cronella-app-demo${SUFFIX}.mp4`)
  stop = await startScreencast(page, target)
  await beat(1800)
} else {
  await page.goto(`http://localhost:5199/browser-sim.html?app=${encodeURIComponent(app)}`)
  await page.evaluate(() => localStorage.clear())
  await page.waitForFunction(() => window.ready)
  f = page.frameLocator('#app')
  target = resolve(out, `10-cronella-no-navegador-SIMULACAO${SUFFIX}.mp4`)
  stop = await startScreencast(page, target)
  await beat(700)
  await page.locator('#url').click()
  await page.locator('#url').pressSequentially(DOMAIN, { delay: 85 })
  await beat(350)
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => window.loaded)
  await f.getByRole('heading', { level: 1 }).waitFor()
  await beat(1800)
}

await f.getByRole('link', { name: 'Criar meu cronograma' }).first().click()
await beat(900)
await f.getByRole('link', { name: 'Adicionar produto' }).click()
await beat(500)
await f.getByLabel('Nome do produto').pressSequentially(NAME, { delay: 55 })
await beat(400)
await f.getByRole('radio', { name: /^Hidratação/ }).click()
await beat(600)
await f.locator('input[type="file"]').setInputFiles(PHOTO)
await f.getByAltText('Prévia da foto do pote').waitFor()
await beat(1100)
await f.getByLabel(/Como usar/).pressSequentially('Aplicar no comprimento e deixar agir 10 min.', { delay: 25 })
await beat(500)
await f.getByRole('button', { name: 'Salvar na prateleira' }).click()
await f.getByAltText(`Foto do pote: ${NAME}`).waitFor()
await beat(1600)

await f.getByRole('link', { name: 'Escolher dias de lavagem' }).click()
await beat(700)
for (const day of ['segunda', 'quarta', 'sábado']) {
  await f.getByRole('button', { name: day, exact: true }).click()
  await beat(380)
}
await f.getByText(/12 rituais/).waitFor()
await beat(1300)
await f.getByRole('button', { name: 'Gerar meu cronograma' }).click()
await f.getByRole('heading', { name: 'Meu cronograma' }).waitFor()
await beat(1400)
await f.locator('.week-day--wash').first().click()
await f.locator('#detalhe-do-dia').scrollIntoViewIfNeeded()
await beat(2200)
console.log('✓', await stop())
await browser.close()
