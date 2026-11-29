import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../components/Toast'
import { WashDayPicker } from '../components/WashDayPicker'
import { Button, ButtonLink, CategoryBadge, EmptyState, ErrorState, Loading, PageTitle, Skeleton, Stepper } from '../components/ui'
import { ApiError, api } from '../lib/api'
import type { RoutinePreview } from '../lib/api'
import { describeWashDays, formatShort } from '../lib/dates'

export function WashDaysPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [days, setDays] = useState<number[]>([])
  const [productCount, setProductCount] = useState<number | null>(null)
  const [preview, setPreview] = useState<RoutinePreview | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.listProducts().then((list) => setProductCount(list.length), (e: Error) => setError(e.message))
    api.getRoutine().then(
      (routine) => setDays(routine.washDays),
      () => undefined, // sem plano ainda: começa vazio
    )
  }, [])

  useEffect(() => {
    if (days.length === 0 || !productCount) {
      setPreview(null)
      return
    }
    let active = true
    setPreviewing(true)
    api.previewRoutine(days).then(
      (result) => active && setPreview(result),
      (e: Error) => active && toast.error(e.message),
    ).finally(() => active && setPreviewing(false))
    return () => {
      active = false
    }
  }, [days, productCount, toast])

  async function generate() {
    setSaving(true)
    try {
      await api.generateRoutine(days)
      toast.success('Seu ritual está pronto.')
      navigate('/app/cronograma')
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Não foi possível gerar o cronograma.')
      setSaving(false)
    }
  }

  if (error) return <div className="page"><ErrorState message={error} onRetry={() => navigate(0)} /></div>
  if (productCount === null) return <div className="page"><Loading /></div>

  return (
    <div className="page page--narrow">
      <Stepper current={2} />
      <PageTitle eyebrow="Passo 2" title="Dias de lavagem">
        <p>Escolha os dias que costuma lavar o cabelo.</p>
      </PageTitle>

      {productCount === 0 ? (
        <EmptyState title="Sua prateleira está vazia" action={<ButtonLink to="/app/prateleira/novo">Adicionar produto</ButtonLink>}>
          <p>Cadastre pelo menos um produto para a Cronella montar o cronograma.</p>
        </EmptyState>
      ) : (
        <>
          <div className="card">
            <WashDayPicker value={days} onChange={setDays} />
            <p className="field__hint washday-hint">
              {days.length === 0 ? 'Nenhum dia escolhido ainda.' : `${days.length} ${days.length === 1 ? 'lavagem' : 'lavagens'} por semana: ${describeWashDays(days)}.`}
            </p>
          </div>

          {days.length > 0 && (
            <section className="card summary" aria-labelledby="resumo-title" aria-busy={previewing}>
              <h2 id="resumo-title" className="summary__title">Resumo das 4 semanas</h2>
              {!preview ? (
                <Skeleton lines={3} />
              ) : (
                <>
                  <p className="summary__range">{formatShort(preview.startDate)} a {formatShort(preview.endDate)} · {preview.totalSessions} rituais</p>
                  <ul className="summary__counts">
                    {preview.hydration > 0 && <li><CategoryBadge category="HYDRATION" /> <strong>{preview.hydration}×</strong></li>}
                    {preview.nutrition > 0 && <li><CategoryBadge category="NUTRITION" /> <strong>{preview.nutrition}×</strong></li>}
                    {preview.reconstruction > 0 && <li><CategoryBadge category="RECONSTRUCTION" /> <strong>{preview.reconstruction}×</strong></li>}
                    {preview.washOnly > 0 && <li><CategoryBadge category={null} /> <strong>{preview.washOnly}×</strong></li>}
                  </ul>
                  {preview.warnings.length > 0 && (
                    <ul className="notice-list">
                      {preview.warnings.map((w) => <li key={w} className="notice">{w}</li>)}
                    </ul>
                  )}
                  <details className="rules">
                    <summary>Como a Cronella decide</summary>
                    <ul>{preview.rules.map((r) => <li key={r}>{r}</li>)}</ul>
                  </details>
                </>
              )}
            </section>
          )}

          <div className="form-actions form-actions--sticky">
            <Button onClick={generate} disabled={days.length === 0 || previewing} loading={saving}>
              Gerar meu cronograma
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
