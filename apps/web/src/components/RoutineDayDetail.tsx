import { useState } from 'react'
import { api } from '../lib/api'
import type { Product, RoutineSession } from '../lib/api'
import { CATEGORIES, categoryClass } from '../lib/categories'
import { formatLong } from '../lib/dates'
import { ProductPhoto } from './ProductCard'
import { useToast } from './Toast'
import { Button, CategoryBadge, CategoryIcon } from './ui'

type RoutineDayDetailProps = {
  date: string
  session?: RoutineSession
  isToday: boolean
  products: Product[]
  onChanged: (session: RoutineSession) => void
  headingLevel?: 'h1' | 'h2'
}

/** "Hoje é dia de...": foto do pote, produto, etapa, como usar e o porquê do dia. */
export function RoutineDayDetail({ date, session, isToday, products, onChanged, headingLevel = 'h2' }: RoutineDayDetailProps) {
  const toast = useToast()
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const Heading = headingLevel

  if (!session) {
    return (
      <section className="day-detail day-detail--rest" aria-live="polite">
        <p className="eyebrow">{isToday ? 'Hoje' : formatLong(date)}</p>
        <Heading className="day-detail__title">Hoje não é dia de lavagem</Heading>
        <p className="day-detail__text">Aproveite para deixar o cabelo descansar. Seu próximo ritual aparece no calendário.</p>
      </section>
    )
  }

  const title = session.category
    ? `${isToday ? 'Hoje é dia de' : 'Dia de'} ${session.categoryLabel.toLowerCase()}`
    : isToday ? 'Hoje é só lavagem' : 'Só lavagem'

  async function toggleDone() {
    if (!session) return
    setSaving(true)
    try {
      const updated = await api.completeSession(session.id, !session.completed)
      onChanged(updated)
      toast.success(updated.completed ? 'Ritual concluído. Arrasou!' : 'Marcação desfeita.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível salvar.')
    } finally {
      setSaving(false)
    }
  }

  async function changeProduct(value: string) {
    if (!session) return
    setSaving(true)
    try {
      const change = value === 'WASH'
        ? { category: null, productId: null }
        : value.startsWith('CAT:')
          ? { category: value.slice(4) as Product['category'], productId: null }
          : { productId: value }
      const updated = await api.editSession(session.id, change)
      onChanged(updated)
      setEditing(false)
      toast.success('Dia ajustado.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível salvar.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={`day-detail ${categoryClass(session.category)}`} aria-live="polite">
      <div className="day-detail__media">
        {session.product ? (
          <ProductPhoto product={session.product} size="lg" />
        ) : (
          <div className={`product-photo product-photo--lg product-photo--empty ${categoryClass(session.category)}`} aria-hidden="true">
            <CategoryIcon category={session.category} size={40} />
          </div>
        )}
      </div>

      <div className="day-detail__body">
        <p className="eyebrow">{isToday ? 'Hoje · ' : ''}{formatLong(date)}</p>
        <Heading className="day-detail__title">{title}</Heading>
        <CategoryBadge category={session.category} label={session.categoryLabel} />

        {session.product ? (
          <div className="day-detail__product">
            <p className="day-detail__product-name">{session.product.name}</p>
            {session.product.brand && <p className="day-detail__brand">{session.product.brand}</p>}
            {session.product.instructions && (
              <div className="day-detail__steps">
                <h3>Como usar</h3>
                <p>{session.product.instructions}</p>
              </div>
            )}
          </div>
        ) : session.productMissing ? (
          <p className="notice">O produto deste dia foi excluído. Escolha outro abaixo.</p>
        ) : null}

        <p className="day-detail__reason"><strong>Por que hoje?</strong> {session.reason}.</p>

        <div className="day-detail__actions">
          <Button onClick={toggleDone} loading={saving && !editing} variant={session.completed ? 'secondary' : 'primary'}>
            {session.completed ? 'Concluído ✓ (desfazer)' : 'Marcar como concluído'}
          </Button>
          <Button variant="ghost" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
            Trocar produto
          </Button>
        </div>

        {editing && (
          <div className="field day-detail__edit">
            <label className="field__label" htmlFor={`swap-${session.id}`}>Produto ou etapa deste dia</label>
            <select
              id={`swap-${session.id}`}
              className="input"
              disabled={saving}
              defaultValue={session.product?.id ?? (session.category ? `CAT:${session.category}` : 'WASH')}
              onChange={(e) => changeProduct(e.target.value)}
            >
              {CATEGORIES.map((c) => {
                const options = products.filter((p) => p.category === c.value)
                return (
                  <optgroup key={c.value} label={c.label}>
                    {options.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    {options.length === 0 && <option value={`CAT:${c.value}`}>{c.label} (sem produto cadastrado)</option>}
                  </optgroup>
                )
              })}
              <option value="WASH">Só lavagem</option>
            </select>
          </div>
        )}
      </div>
    </section>
  )
}
