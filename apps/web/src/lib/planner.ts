// Mesmas regras do RoutinePlanner.java, usadas pela versão de prévia (sem backend).
// Mantenha os dois em sincronia: os testes de planner.test.ts espelham os do Java.
import type { Category } from './api'
import { addDays } from './dates'

export type ProductRef = { id: string; category: Category }
export type PlannedSession = { date: string; category?: Category; productId?: string; reason: string }
export type Plan = { startDate: string; weeks: number; sessions: PlannedSession[]; warnings: string[]; rules: string[] }

export const REASON_ALTERNATION = 'Alternância entre hidratação e nutrição'
export const REASON_SINGLE = 'Única etapa de hidratação/nutrição cadastrada na prateleira'
export const REASON_RECONSTRUCTION = 'Reconstrução quinzenal: no máximo 1 vez a cada 2 semanas'
export const REASON_WASH_ONLY = 'Só lavagem: cadastre uma máscara de hidratação ou nutrição'

export const RULES = [
  'Só entram etapas que têm produto na sua prateleira.',
  'Hidratação e nutrição se alternam, começando pela hidratação.',
  'Reconstrução entra no máximo 1 vez a cada 2 semanas, e só com 2 ou mais lavagens por semana.',
  'Produtos da mesma etapa se revezam pela ordem de cadastro.',
  'Você pode trocar o produto ou a etapa de qualquer dia manualmente.',
]

/** Segunda-feira da semana de `date` (ISO yyyy-mm-dd). */
export function weekStart(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const day = new Date(y, m - 1, d, 12).getDay()
  return addDays(date, -((day + 6) % 7))
}

export function plan(anyDayOfFirstWeek: string, weeks: number, washDays: number[], products: ProductRef[]): Plan {
  if (washDays.length === 0) throw new Error('Escolha pelo menos um dia de lavagem.')
  const start = weekStart(anyDayOfFirstWeek)
  const days = [...new Set(washDays)].sort((a, b) => a - b)

  const byCategory = new Map<Category, string[]>()
  for (const p of products) byCategory.set(p.category, [...(byCategory.get(p.category) ?? []), p.id])

  const alternating: Category[] = (['HYDRATION', 'NUTRITION'] as Category[]).filter((c) => byCategory.has(c))
  const canReconstruct = byCategory.has('RECONSTRUCTION') && days.length >= 2
  const cursor = new Map<Category, number>()
  let alternationIndex = 0
  const sessions: PlannedSession[] = []

  for (let week = 0; week < weeks; week++) {
    const monday = addDays(start, week * 7)
    const lastWashDay = days[days.length - 1]
    for (const day of days) {
      const date = addDays(monday, day - 1)
      let category: Category | undefined
      let reason: string
      if (canReconstruct && week % 2 === 1 && day === lastWashDay) {
        category = 'RECONSTRUCTION'
        reason = REASON_RECONSTRUCTION
      } else if (alternating.length > 0) {
        category = alternating[alternationIndex % alternating.length]
        alternationIndex++
        reason = alternating.length === 2 ? REASON_ALTERNATION : REASON_SINGLE
      } else {
        reason = REASON_WASH_ONLY
      }
      let productId: string | undefined
      if (category) {
        const options = byCategory.get(category)!
        const index = cursor.get(category) ?? 0
        productId = options[index % options.length]
        cursor.set(category, index + 1)
      }
      sessions.push({ date, category, productId, reason })
    }
  }
  return { startDate: start, weeks, sessions, warnings: warnings(byCategory, days.length), rules: RULES }
}

function warnings(byCategory: Map<Category, string[]>, washesPerWeek: number): string[] {
  const list: string[] = []
  if (byCategory.size === 0) return ['Cadastre pelo menos um produto para montar o cronograma.']
  const h = byCategory.has('HYDRATION')
  const n = byCategory.has('NUTRITION')
  if (!h && !n) list.push('Sem máscara de hidratação ou nutrição, os outros dias ficam como "só lavagem".')
  else if (!h) list.push('Sem produto de hidratação na prateleira: o plano usa só nutrição.')
  else if (!n) list.push('Sem produto de nutrição na prateleira: o plano usa só hidratação.')
  if (byCategory.has('RECONSTRUCTION') && washesPerWeek < 2) {
    list.push('Com 1 lavagem por semana, a reconstrução não entra automaticamente. Se quiser, adicione manualmente em um dia do calendário.')
  }
  return list
}
