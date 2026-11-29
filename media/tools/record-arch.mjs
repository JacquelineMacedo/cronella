// Take 02: abre docs/CRONELLA_ARQUITETURA_V2.excalidraw (diagrama da Jacque) no Excalidraw e passeia
// com zoom: dev local → Nginx/Frontend/Backend → PostgreSQL/fotos → VPS → 4G → fluxo do MVP. É uma captura real da navegação no arquivo.
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startScreencast } from '../../apps/web/e2e/screencast.ts'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')
const out = resolve(root, 'media/takes')
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] })
const context = await browser.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 })
const page = await context.newPage()
await page.goto(`http://localhost:5199/excalidraw.html?root=${encodeURIComponent(root)}`)
await page.waitForFunction(() => Boolean(window.excalidraw))
await page.waitForTimeout(2500)

// Foco = caixas cujo texto contém cada trecho (o texto fica dentro da caixa via containerId).
const focus = (texts, duration = 700) => page.evaluate(([texts, duration]) => {
  const api = window.excalidraw
  const all = api.getSceneElements()
  const picked = []
  for (const t of texts) {
    for (const label of all.filter((e) => e.type === 'text' && e.text.includes(t))) {
      picked.push(label)
      const box = all.find((e) => e.id === label.containerId)
      if (box && box.type !== 'arrow') picked.push(box)
    }
  }
  api.scrollToContent(picked.length ? picked : all, { fitToContent: true, animate: true, duration })
}, [texts, duration])

await focus([], 10)
await page.waitForTimeout(800)
const target = resolve(out, '02-arquitetura-excalidraw.mp4')
const stop = await startScreencast(page, target)
await page.waitForTimeout(1400)                                                         // visão geral
await focus(['Desenvolvimento local', 'Git + Docker'], 800); await page.waitForTimeout(1300)
await focus(['Nginx', 'Frontend', 'Backend'], 800); await page.waitForTimeout(1500)
await focus(['Backend', 'PostgreSQL', 'Armazenamento'], 800); await page.waitForTimeout(1500)
await focus(['VPS HostGator'], 800); await page.waitForTimeout(1200)
await focus(['Navegador web', 'Validação externa'], 800); await page.waitForTimeout(1300)
await focus(['Fluxo do MVP', '1. Cadastro', '4. Cronograma'], 800); await page.waitForTimeout(1500)
await focus([], 900); await page.waitForTimeout(1500)                                   // volta para o todo
console.log('✓', await stop())
await browser.close()
