import { Link } from 'react-router-dom'
import { BrandMark, BrandSymbol } from '../components/BrandMark'
import { CategoryBadge } from '../components/ui'

const PALETTE = [
  { name: 'Creme', hex: '#F8F3EE', role: 'Fundo' },
  { name: 'Rosa chá', hex: '#F6D8E3', role: 'Superfícies' },
  { name: 'Rosa antigo', hex: '#E8B8C7', role: 'Acentos' },
  { name: 'Nude', hex: '#C9A79C', role: 'Detalhes' },
  { name: 'Marrom profundo', hex: '#4B3935', role: 'Texto e CTA' },
]

const SUPPORT = [
  { name: 'Hidratação', hex: '#DCECF7' },
  { name: 'Nutrição', hex: '#F9E8D5' },
  { name: 'Reconstrução', hex: '#F4DAE3' },
]

/** Guia de marca vivo: os mesmos tokens e componentes usados no app. */
export function BrandPage() {
  return (
    <main className="brand-page">
      <section className="brand-page__hero">
        <BrandSymbol size={120} title="Símbolo da Cronella" />
        <p className="brand-page__word">cronella<span>.</span></p>
        <p className="brand-page__tag">Seu cabelo, seu ritual.</p>
      </section>

      <section className="brand-page__section" aria-labelledby="paleta">
        <h2 id="paleta" className="eyebrow">Paleta</h2>
        <ul className="swatches">
          {PALETTE.map((c) => (
            <li key={c.hex} className="swatch">
              <span className="swatch__chip" style={{ background: c.hex }} />
              <span className="swatch__name">{c.name}</span>
              <span className="swatch__hex">{c.hex} · {c.role}</span>
            </li>
          ))}
        </ul>
        <ul className="swatches swatches--support">
          {SUPPORT.map((c) => (
            <li key={c.hex} className="swatch">
              <span className="swatch__chip swatch__chip--sm" style={{ background: c.hex }} />
              <span className="swatch__name">{c.name}</span>
              <span className="swatch__hex">{c.hex}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="brand-page__section" aria-labelledby="tipografia">
        <h2 id="tipografia" className="eyebrow">Tipografia</h2>
        <div className="type-samples">
          <p className="type-sample type-sample--display">Aa <span>Playfair Display · títulos</span></p>
          <p className="type-sample type-sample--ui">Aa <span>Montserrat · interface</span></p>
        </div>
      </section>

      <section className="brand-page__section" aria-labelledby="componentes">
        <h2 id="componentes" className="eyebrow">Componentes</h2>
        <div className="brand-page__components">
          <BrandMark size={34} />
          <div className="proof__legend">
            <CategoryBadge category="HYDRATION" />
            <CategoryBadge category="NUTRITION" />
            <CategoryBadge category="RECONSTRUCTION" />
          </div>
          <Link className="btn btn--primary" to="/"><span>Criar meu cronograma</span></Link>
        </div>
      </section>
    </main>
  )
}
