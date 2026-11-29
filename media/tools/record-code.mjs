// Grava os takes 03 (código) em vertical 1080×1920 a partir dos arquivos REAIS do repositório.
// É uma REENCENAÇÃO: a digitação é automatizada (marcada como DEMO no manifesto).
// Uso: node record-code.mjs   (com `npx vite --port 5199` rodando nesta pasta)
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startScreencast } from '../../apps/web/e2e/screencast.ts'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')
const out = resolve(root, 'media/takes')
mkdirSync(out, { recursive: true })

const ONLY = process.argv[2]
const TAKES = [
  {
    name: '03a-codigo-ProductCard-REENCENACAO',
    file: 'apps/web/src/components/ProductCard.tsx',
    start: 'export function ProductCard(',
    end: null,
  },
  {
    name: '03b-codigo-endpoint-produtos-REENCENACAO',
    file: 'apps/api/src/main/java/dev/jacquetech/cronella/product/ProductController.java',
    start: '    @PostMapping(consumes',
    end: '.body(ProductResponse.from(product));\n    }',
  },
  {
    name: '03c-codigo-regra-reconstrucao-REENCENACAO',
    file: 'apps/api/src/main/java/dev/jacquetech/cronella/routine/RoutinePlanner.java',
    start: '                if (canReconstruct',
    end: 'reason = REASON_WASH_ONLY;\n                }',
  },
]

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] })

for (const take of TAKES.filter((t) => !ONLY || t.name.startsWith(ONLY))) {
  const context = await browser.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 })
  const page = await context.newPage()
  await page.goto(`http://localhost:5199/editor.html?root=${encodeURIComponent(root)}&file=${encodeURIComponent(take.file)}&font=13`)
  await page.waitForFunction(() => window.ready === true && window.fullSource.length > 0)
  const segment = await page.evaluate(([s, e]) => window.prepare(s, e), [take.start, take.end])
  await page.waitForTimeout(500)

  const target = resolve(out, `${take.name}.mp4`)
  const stop = await startScreencast(page, target)
  await page.waitForTimeout(800)
  // Digita em pedaços pequenos, com ritmo humano: pausa maior em quebras de linha e indentação de uma vez.
  const tokens = segment.match(/\n[ \t]*|[^\n]/g)
  for (const token of tokens) {
    await page.evaluate((t) => window.typeChunk(t), token)
    const pause = token.startsWith('\n') ? 160 : /[{}();]/.test(token) ? 70 : 32
    await page.waitForTimeout(pause)
  }
  await page.waitForTimeout(1600)
  console.log(`✓ ${await stop()} (${segment.length} caracteres)`)
  await context.close()
}

await browser.close()
