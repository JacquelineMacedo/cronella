import { useId } from 'react'

type BrandMarkProps = {
  size?: number
  /** "color" usa o degradê da marca; "mono" usa a cor do texto atual (funciona em monocromia). */
  tone?: 'color' | 'mono'
  title?: string
}

/**
 * Símbolo original da Cronella: três pétalas que nascem do mesmo ponto e se curvam como
 * mechas de cabelo. Desenho vetorial próprio, sem cópia de mockups de referência.
 */
export function BrandSymbol({ size = 40, tone = 'color', title }: BrandMarkProps) {
  const id = useId().replace(/:/g, '')
  const fill = (n: number) => (tone === 'mono' ? 'currentColor' : `url(#${id}-g${n})`)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {tone === 'color' && (
        <defs>
          <linearGradient id={`${id}-g1`} x1="20" y1="58" x2="40" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#4B3935" />
            <stop offset="0.55" stopColor="#A9787F" />
            <stop offset="1" stopColor="#E8B8C7" />
          </linearGradient>
          <linearGradient id={`${id}-g2`} x1="26" y1="58" x2="62" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#7A5650" />
            <stop offset="1" stopColor="#E8B8C7" />
          </linearGradient>
          <linearGradient id={`${id}-g3`} x1="20" y1="58" x2="8" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#8E6A62" />
            <stop offset="1" stopColor="#C9A79C" />
          </linearGradient>
        </defs>
      )}
      <path d="M22 58C5 46 12 21 41 4c-11 13-14 26-8 37 3.5 6.5-2 14-11 17Z" fill={fill(1)} />
      <path d="M26 58c3-15 16-28 36-32-11 5-17 13-21 21-3.5 7-8 10.5-15 11Z" fill={fill(2)} opacity={tone === 'mono' ? 0.75 : 1} />
      <path d="M19 58C8 52 3 39 10 25c1 11 5 19 11 25 2 2.4 1.4 6.4-2 8Z" fill={fill(3)} opacity={tone === 'mono' ? 0.55 : 1} />
    </svg>
  )
}

/** Logotipo horizontal: símbolo + "cronella." sempre em minúsculas, com ponto. */
export function BrandMark({ size = 32, tone = 'color' }: BrandMarkProps) {
  return (
    <span className="brandmark" aria-label="cronella.">
      <BrandSymbol size={size} tone={tone} />
      <span className="brandmark__word" aria-hidden="true">
        cronella<span className="brandmark__dot">.</span>
      </span>
    </span>
  )
}
