import type { Routine, RoutineSession } from '../lib/api'
import { categoryClass } from '../lib/categories'
import { WEEKDAYS, dayNumber, formatShort, isoWeekday, weeksBetween } from '../lib/dates'
import { ProductPhoto } from './ProductCard'
import { CategoryIcon } from './ui'

type RoutineCalendarProps = {
  routine: Routine
  view: 'week' | 'month'
  weekIndex: number
  selectedDate: string | null
  today: string
  onSelect: (date: string) => void
  onWeekChange: (index: number) => void
}

export function RoutineCalendar({ routine, view, weekIndex, selectedDate, today, onSelect, onWeekChange }: RoutineCalendarProps) {
  const weeks = weeksBetween(routine.startDate, routine.endDate)
  const byDate = new Map(routine.sessions.map((s) => [s.date, s]))

  if (view === 'month') {
    return (
      <div className="calendar calendar--month">
        <div className="calendar__weekdays" aria-hidden="true">
          {WEEKDAYS.map((d) => <span key={d.iso}>{d.short}</span>)}
        </div>
        <div className="calendar__grid" role="grid" aria-label="Cronograma de 4 semanas">
          {weeks.map((week, w) => (
            <div className="calendar__row" role="row" key={w}>
              {week.map((date) => (
                <MonthCell
                  key={date}
                  date={date}
                  session={byDate.get(date)}
                  isToday={date === today}
                  selected={date === selectedDate}
                  onSelect={onSelect}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    )
  }

  const week = weeks[Math.min(weekIndex, weeks.length - 1)]
  return (
    <div className="calendar calendar--week">
      <div className="week-nav">
        <button type="button" className="btn btn--ghost btn--small" disabled={weekIndex === 0} onClick={() => onWeekChange(weekIndex - 1)}>
          <span aria-hidden="true">‹</span><span className="visually-hidden">Semana anterior</span>
        </button>
        <p className="week-nav__label" aria-live="polite">
          Semana {weekIndex + 1} de {weeks.length} · {formatShort(week[0])} – {formatShort(week[6])}
        </p>
        <button type="button" className="btn btn--ghost btn--small" disabled={weekIndex >= weeks.length - 1} onClick={() => onWeekChange(weekIndex + 1)}>
          <span aria-hidden="true">›</span><span className="visually-hidden">Próxima semana</span>
        </button>
      </div>
      <ul className="week-list">
        {week.map((date) => {
          const session = byDate.get(date)
          const weekday = WEEKDAYS[isoWeekday(date) - 1]
          return (
            <li key={date}>
              <button
                type="button"
                className={`week-day ${session ? 'week-day--wash ' + categoryClass(session.category) : ''} ${date === selectedDate ? 'is-selected' : ''} ${date === today ? 'is-today' : ''}`}
                onClick={() => onSelect(date)}
                aria-label={describe(date, session, date === today)}
              >
                <span className="week-day__date">
                  <span className="week-day__name">{weekday.short}</span>
                  <span className="week-day__num">{dayNumber(date)}</span>
                </span>
                {session ? (
                  <span className="week-day__content">
                    {session.product ? <ProductPhoto product={session.product} size="sm" /> : <span className="week-day__icon"><CategoryIcon category={session.category} /></span>}
                    <span className="week-day__text">
                      <span className="week-day__category">{session.categoryLabel}</span>
                      <span className="week-day__product">
                        {session.product?.name ?? (session.productMissing ? 'Escolha um produto' : 'Dia de lavagem')}
                      </span>
                    </span>
                    {session.completed && <span className="week-day__done" aria-hidden="true">✓</span>}
                  </span>
                ) : (
                  <span className="week-day__rest">Sem lavagem</span>
                )}
                {date === today && <span className="today-pill">hoje</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function MonthCell({ date, session, isToday, selected, onSelect }: {
  date: string
  session?: RoutineSession
  isToday: boolean
  selected: boolean
  onSelect: (date: string) => void
}) {
  return (
    <button
      type="button"
      role="gridcell"
      className={`month-cell ${session ? 'month-cell--wash ' + categoryClass(session.category) : ''} ${isToday ? 'is-today' : ''} ${selected ? 'is-selected' : ''}`}
      onClick={() => onSelect(date)}
      aria-label={describe(date, session, isToday)}
      aria-selected={selected}
    >
      <span className="month-cell__num">{dayNumber(date)}</span>
      {session && (
        <span className="month-cell__mark">
          <CategoryIcon category={session.category} size={16} />
          <span className="month-cell__label">{session.categoryLabel}</span>
        </span>
      )}
      {session?.completed && <span className="month-cell__done" aria-hidden="true">✓</span>}
    </button>
  )
}

function describe(date: string, session: RoutineSession | undefined, isToday: boolean): string {
  const prefix = (isToday ? 'Hoje, ' : '') + formatShort(date)
  if (!session) return `${prefix}: sem lavagem`
  const product = session.product ? `, ${session.product.name}` : ''
  return `${prefix}: ${session.categoryLabel}${product}${session.completed ? ', concluído' : ''}`
}
