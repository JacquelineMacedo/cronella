import { Link } from 'react-router-dom'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { Category } from '../lib/api'
import { categoryClass, categoryLabel } from '../lib/categories'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  loading?: boolean
}

export function Button({ variant = 'primary', loading = false, disabled, children, className = '', ...rest }: ButtonProps) {
  return (
    <button
      className={`btn btn--${variant} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <span className="btn__spinner" aria-hidden="true" />}
      <span>{children}</span>
    </button>
  )
}

export function ButtonLink({ to, variant = 'primary', children }: { to: string; variant?: ButtonProps['variant']; children: ReactNode }) {
  return (
    <Link className={`btn btn--${variant}`} to={to}>
      <span>{children}</span>
    </Link>
  )
}

/** Ícones originais por etapa. A cor nunca é a única pista: sempre vêm com o rótulo. */
export function CategoryIcon({ category, size = 18 }: { category?: Category | null; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  switch (category) {
    case 'HYDRATION':
      return (
        <svg {...common}>
          <path d="M12 3.5c3.2 4 5.5 7.1 5.5 10a5.5 5.5 0 0 1-11 0c0-2.9 2.3-6 5.5-10Z" />
          <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" />
        </svg>
      )
    case 'NUTRITION':
      return (
        <svg {...common}>
          <path d="M6 18c0-7 4.5-11.5 12-12-.5 7.5-5 12-12 12Z" />
          <path d="M6 18 13 11" />
        </svg>
      )
    case 'RECONSTRUCTION':
      return (
        <svg {...common}>
          <path d="M12 3 19 6v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6l7-3Z" />
          <path d="M9 12.5c1.5-1.8 4.5-1.8 6 0" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <circle cx="8" cy="9" r="2" />
          <circle cx="15" cy="7" r="1.5" />
          <circle cx="14" cy="14" r="3" />
        </svg>
      )
  }
}

export function CategoryBadge({ category, label }: { category?: Category | null; label?: string }) {
  return (
    <span className={`badge ${categoryClass(category)}`}>
      <CategoryIcon category={category} size={16} />
      {label ?? categoryLabel(category)}
    </span>
  )
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <svg className="empty__art" width="120" height="72" viewBox="0 0 120 72" aria-hidden="true">
        <path d="M8 58c22-30 52-40 104-46" fill="none" stroke="#E8B8C7" strokeWidth="2" strokeLinecap="round" />
        <path d="M14 66c24-24 54-32 96-36" fill="none" stroke="#C9A79C" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="96" cy="16" r="5" fill="#F6D8E3" />
      </svg>
      <h2 className="empty__title">{title}</h2>
      {children && <div className="empty__text">{children}</div>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state-error" role="alert">
      <p>{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Tentar novamente
        </Button>
      )}
    </div>
  )
}

export function Skeleton({ lines = 3, card = false }: { lines?: number; card?: boolean }) {
  return (
    <div className={card ? 'skeleton skeleton--card' : 'skeleton'} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className="skeleton__line" style={{ width: `${90 - i * 18}%` }} />
      ))}
    </div>
  )
}

export function Loading({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="loading" role="status" aria-live="polite">
      <span className="visually-hidden">{label}</span>
      <Skeleton card />
      <Skeleton card />
    </div>
  )
}

export function Stepper({ current }: { current: 1 | 2 | 3 }) {
  const steps = ['Prateleira', 'Dias de lavagem', 'Cronograma']
  return (
    <ol className="stepper" aria-label="Etapas">
      {steps.map((label, index) => {
        const step = index + 1
        const state = step < current ? 'done' : step === current ? 'current' : 'todo'
        return (
          <li key={label} className={`stepper__item stepper__item--${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="stepper__dot">{state === 'done' ? '✓' : step}</span>
            <span className="stepper__label">{label}</span>
          </li>
        )
      })}
    </ol>
  )
}

export function PageTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="page-title">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {children && <div className="page-title__lead">{children}</div>}
    </header>
  )
}
