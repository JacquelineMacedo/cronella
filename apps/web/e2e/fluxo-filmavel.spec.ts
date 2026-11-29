import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { startScreencast } from './screencast'

// Cenário filmável do EP 01, contra a stack real (Nginx + API Java + PostgreSQL):
// produto "Máscara Hidratante" com foto de demonstração (ilustração original), dias seg/qua/sáb,
// calendário e dia de hidratação. Também confere a persistência recarregando a página.

const here = path.dirname(fileURLToPath(import.meta.url))
const PHOTO = path.join(here, 'fixtures', 'pote-mascara-ilustracao.png')
const OUT = path.join(here, '..', 'e2e-output')
const film = process.env.FILM === '1'

mkdirSync(OUT, { recursive: true })

/** Pausa só quando estamos gravando, para o vídeo respirar entre as ações. */
async function beat(page: Page, ms = 700) {
  if (film) await page.waitForTimeout(ms)
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: path.join(OUT, `${name}.png`) })
}

function mondayOfThisWeek(): string {
  const now = new Date()
  const day = now.getDay() === 0 ? 7 : now.getDay()
  now.setDate(now.getDate() - (day - 1))
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

test('cadastro, dias de lavagem e calendário persistidos', async ({ page }) => {
  // Take 04: produtos (landing → cadastro com foto → prateleira)
  let stop = await startScreencast(page, path.join(OUT, '04-produtos-1080x1920.mp4'))

  // 1. Landing
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Seu cabelo')
  await beat(page, 1200)
  await shot(page, '01-landing')
  await page.getByRole('link', { name: 'Criar meu cronograma' }).first().click()

  // 2. Prateleira vazia → cadastro
  await expect(page.getByRole('heading', { name: 'Vamos organizar seus cuidados?' })).toBeVisible()
  await beat(page)
  await page.getByRole('link', { name: 'Adicionar produto' }).click()

  await page.getByLabel('Nome do produto').pressSequentially('Máscara Hidratante', { delay: film ? 60 : 0 })
  await beat(page, 400)
  await page.getByRole('radio', { name: /^Hidratação/ }).click()
  await beat(page, 500)
  await page.locator('input[type="file"]').setInputFiles(PHOTO)
  await expect(page.getByAltText('Prévia da foto do pote')).toBeVisible()
  await beat(page, 600)
  await page.getByLabel(/Como usar/).fill('Aplicar no comprimento e deixar agir por 10 minutos.')
  await shot(page, '02-formulario-produto')
  await beat(page, 500)
  await page.getByRole('button', { name: 'Salvar na prateleira' }).click()

  await expect(page.getByRole('heading', { name: 'Máscara Hidratante' })).toBeVisible()
  await expect(page.getByAltText('Foto do pote: Máscara Hidratante')).toBeVisible()
  await beat(page, 900)
  await shot(page, '03-prateleira')
  await stop()

  // Take 05: dias de lavagem → calendário → "hoje é dia de hidratação"
  stop = await startScreencast(page, path.join(OUT, '05-calendario-1080x1920.mp4'))

  // 3. Dias de lavagem: seg, qua, sáb
  await page.getByRole('link', { name: 'Escolher dias de lavagem' }).click()
  for (const day of ['segunda', 'quarta', 'sábado']) {
    await page.getByRole('button', { name: day, exact: true }).click()
    await beat(page, 350)
  }
  await expect(page.getByText('3 lavagens por semana: seg, qua e sáb.')).toBeVisible()
  await expect(page.getByText(/12 rituais/)).toBeVisible()
  await beat(page, 900)
  await shot(page, '04-dias-de-lavagem')
  await page.getByRole('button', { name: 'Gerar meu cronograma' }).click()

  // 4. Calendário
  await expect(page.getByRole('heading', { name: 'Meu cronograma' })).toBeVisible()
  await expect(page.getByText('Seu ritual está pronto: lavagens de seg, qua e sáb.')).toBeVisible()
  await beat(page, 1000)

  // Persistência: recarregar a página e continuar vendo o mesmo plano.
  await page.reload()
  await expect(page.getByText('Seu ritual está pronto: lavagens de seg, qua e sáb.')).toBeVisible()
  const firstWashDay = page.locator('.week-day--wash').first()
  await expect(firstWashDay).toContainText('Hidratação')
  await expect(firstWashDay).toContainText('Máscara Hidratante')
  await firstWashDay.click()
  await expect(page.locator('.day-detail__title')).toContainText(/dia de hidratação/i)
  await expect(page.locator('.day-detail__product-name')).toHaveText('Máscara Hidratante')
  await page.locator('#detalhe-do-dia').scrollIntoViewIfNeeded()
  await beat(page, 1200)
  await shot(page, '05-calendario-dia')

  // Visão de 4 semanas
  await page.locator('.calendar-layout').scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: '4 semanas' }).click()
  await expect(page.locator('.month-cell--wash')).toHaveCount(12)
  await beat(page, 1200)
  await shot(page, '06-calendario-4-semanas')

  // 5. "Hoje é dia de..." no primeiro dia de lavagem do plano (segunda desta semana)
  await page.goto(`/app/hoje?data=${mondayOfThisWeek()}`)
  await expect(page.locator('.day-detail__title')).toContainText(/dia de hidratação/i)
  await expect(page.getByAltText('Foto do pote: Máscara Hidratante')).toBeVisible()
  await expect(page.getByText('Aplicar no comprimento e deixar agir por 10 minutos.')).toBeVisible()
  await beat(page, 1500)
  await shot(page, '07-hoje-e-dia-de-hidratacao')
  await stop()
})
