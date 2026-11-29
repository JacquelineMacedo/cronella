import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RoutineDayDetail } from '../components/RoutineDayDetail'
import { ButtonLink, EmptyState, ErrorState, Loading } from '../components/ui'
import { ApiError, api } from '../lib/api'
import type { Product, Today } from '../lib/api'
import { formatLong, todayIso } from '../lib/dates'

export function TodayPage() {
  const [params] = useSearchParams()
  // ?data=aaaa-mm-dd permite abrir outro dia (útil para revisar o plano e para gravar).
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('data') ?? '') ? params.get('data')! : todayIso()
  const [today, setToday] = useState<Today | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'no-plan' | 'error'>('loading')
  const [error, setError] = useState('')

  const load = useCallback(() => {
    setState('loading')
    Promise.all([api.today(date), api.listProducts()]).then(
      ([t, p]) => {
        setToday(t)
        setProducts(p)
        setState('ready')
      },
      (e) => {
        if (e instanceof ApiError && e.code === 'NO_PLAN') setState('no-plan')
        else {
          setError(e instanceof Error ? e.message : 'Erro ao carregar.')
          setState('error')
        }
      },
    )
  }, [date])

  useEffect(load, [load])

  if (state === 'loading') return <div className="page"><Loading /></div>
  if (state === 'error') return <div className="page"><ErrorState message={error} onRetry={load} /></div>
  if (state === 'no-plan' || !today) {
    return (
      <div className="page">
        <EmptyState title="Vamos organizar seus cuidados?" action={<ButtonLink to="/app/prateleira">Criar meu cronograma</ButtonLink>}>
          <p>Cadastre seus produtos e escolha os dias de lavagem para ver aqui o ritual de cada dia.</p>
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="page page--today">
      <RoutineDayDetail
        date={today.date}
        session={today.session}
        isToday={today.date === todayIso()}
        products={products}
        headingLevel="h1"
        onChanged={(session) => setToday((t) => t && { ...t, session })}
      />
      {today.next && (
        <aside className="next-ritual" aria-label="Próximo ritual">
          <p className="eyebrow">Próximo ritual</p>
          <p className="next-ritual__text">
            <strong>{formatLong(today.next.date)}</strong> · {today.next.categoryLabel}
            {today.next.product ? ` com ${today.next.product.name}` : ''}
          </p>
          <ButtonLink to="/app/cronograma" variant="secondary">Ver cronograma</ButtonLink>
        </aside>
      )}
    </div>
  )
}
