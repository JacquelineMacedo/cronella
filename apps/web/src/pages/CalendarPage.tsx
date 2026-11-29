import { useCallback, useEffect, useState } from 'react'
import { RoutineCalendar } from '../components/RoutineCalendar'
import { RoutineDayDetail } from '../components/RoutineDayDetail'
import { ButtonLink, EmptyState, ErrorState, Loading, PageTitle, Stepper } from '../components/ui'
import { ApiError, api } from '../lib/api'
import type { Product, Routine, RoutineSession } from '../lib/api'
import { describeWashDays, todayIso, weeksBetween } from '../lib/dates'

export function CalendarPage() {
  const today = todayIso()
  const [routine, setRoutine] = useState<Routine | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading')
  const [error, setError] = useState('')
  const [view, setView] = useState<'week' | 'month'>('week')
  const [weekIndex, setWeekIndex] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)

  const load = useCallback(() => {
    setState('loading')
    Promise.all([api.getRoutine(), api.listProducts()]).then(
      ([r, p]) => {
        setRoutine(r)
        setProducts(p)
        const weeks = weeksBetween(r.startDate, r.endDate)
        const current = weeks.findIndex((w) => w.includes(today))
        setWeekIndex(current >= 0 ? current : 0)
        setSelected(current >= 0 ? today : r.startDate)
        setState('ready')
      },
      (e) => {
        if (e instanceof ApiError && e.code === 'NO_PLAN') {
          setState('empty')
        } else {
          setError(e instanceof Error ? e.message : 'Erro ao carregar.')
          setState('error')
        }
      },
    )
  }, [today])

  useEffect(load, [load])

  function onChanged(updated: RoutineSession) {
    setRoutine((r) => r && { ...r, sessions: r.sessions.map((s) => (s.id === updated.id ? updated : s)) })
  }

  if (state === 'loading') return <div className="page"><Loading label="Carregando seu cronograma…" /></div>
  if (state === 'error') return <div className="page"><ErrorState message={error} onRetry={load} /></div>
  if (state === 'empty' || !routine) {
    return (
      <div className="page">
        <Stepper current={3} />
        <EmptyState title="Seu cronograma ainda não existe" action={<ButtonLink to="/app/dias">Escolher dias de lavagem</ButtonLink>}>
          <p>Escolha seus dias de lavagem e a Cronella monta as próximas 4 semanas.</p>
        </EmptyState>
      </div>
    )
  }

  const session = routine.sessions.find((s) => s.date === selected)

  return (
    <div className="page">
      <Stepper current={3} />
      <PageTitle eyebrow="Passo 3" title="Meu cronograma">
        <p>Seu ritual está pronto: lavagens de {describeWashDays(routine.washDays)}.</p>
      </PageTitle>

      {routine.warnings.length > 0 && (
        <ul className="notice-list">{routine.warnings.map((w) => <li key={w} className="notice">{w}</li>)}</ul>
      )}

      <div className="view-toggle" role="group" aria-label="Visualização">
        <button type="button" className={`view-toggle__btn ${view === 'week' ? 'is-active' : ''}`} aria-pressed={view === 'week'} onClick={() => setView('week')}>Semana</button>
        <button type="button" className={`view-toggle__btn ${view === 'month' ? 'is-active' : ''}`} aria-pressed={view === 'month'} onClick={() => setView('month')}>4 semanas</button>
      </div>

      <div className="calendar-layout">
        <RoutineCalendar
          routine={routine}
          view={view}
          weekIndex={weekIndex}
          selectedDate={selected}
          today={today}
          onSelect={setSelected}
          onWeekChange={setWeekIndex}
        />
        {selected && (
          <div className="calendar-layout__detail" id="detalhe-do-dia">
            <RoutineDayDetail
              key={selected}
              date={selected}
              session={session}
              isToday={selected === today}
              products={products}
              onChanged={onChanged}
            />
          </div>
        )}
      </div>

      <p className="regen">Quer mudar os dias? <ButtonLink to="/app/dias" variant="ghost">Gerar de novo</ButtonLink></p>
    </div>
  )
}
