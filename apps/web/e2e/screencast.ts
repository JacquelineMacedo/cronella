// Gravação nítida em 1080×1920: usa o screencast do DevTools (CDP), que entrega os quadros em
// pixels reais do dispositivo (viewport 540×960 × deviceScaleFactor 2). O vídeo nativo do
// Playwright grava no tamanho CSS e ficaria borrado ao ampliar.
import type { Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

type Frame = { file: string; t: number }

export async function startScreencast(page: Page, outFile: string) {
  const framesDir = outFile.replace(/\.mp4$/, '-frames')
  rmSync(framesDir, { recursive: true, force: true })
  mkdirSync(framesDir, { recursive: true })
  const cdp = await page.context().newCDPSession(page)
  const frames: Frame[] = []
  let n = 0

  cdp.on('Page.screencastFrame', async ({ data, sessionId, metadata }) => {
    const file = path.join(framesDir, `${String(n++).padStart(6, '0')}.jpg`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    frames.push({ file, t: metadata.timestamp ?? Date.now() / 1000 })
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => undefined)
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 })

  return async function stop() {
    await cdp.send('Page.stopScreencast').catch(() => undefined)
    if (frames.length === 0) return null
    // Concat do ffmpeg com a duração real de cada quadro (o screencast só emite quando a tela muda).
    const lines: string[] = []
    frames.forEach((frame, i) => {
      const next = frames[i + 1]?.t ?? frame.t + 1.5
      lines.push(`file '${frame.file}'`, `duration ${Math.max(next - frame.t, 1 / 30).toFixed(4)}`)
    })
    lines.push(`file '${frames[frames.length - 1].file}'`)
    const list = path.join(framesDir, 'frames.txt')
    writeFileSync(list, lines.join('\n'))
    try {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list,
        '-vf', 'fps=30,scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0xF8F3EE',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outFile])
      rmSync(framesDir, { recursive: true, force: true })
      return outFile
    } catch (error) {
      console.warn(`screencast: ffmpeg falhou (${String(error)}); quadros mantidos em ${framesDir}`)
      return list // sem ffmpeg: os quadros e a lista ficam para montar depois
    }
  }
}
