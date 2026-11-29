// Datas do cronograma: a API trabalha com datas ISO (yyyy-mm-dd) sem fuso; aqui elas viram
// datas locais ao meio-dia para não "pularem" de dia por causa de horário de verão/fuso.

export const WEEKDAYS = [
  { iso: 1, short: 'seg', long: 'segunda' },
  { iso: 2, short: 'ter', long: 'terça' },
  { iso: 3, short: 'qua', long: 'quarta' },
  { iso: 4, short: 'qui', long: 'quinta' },
  { iso: 5, short: 'sex', long: 'sexta' },
  { iso: 6, short: 'sáb', long: 'sábado' },
  { iso: 7, short: 'dom', long: 'domingo' },
] as const

export function parseIso(date: string): Date {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}

export function toIso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(date: string, days: number): string {
  const value = parseIso(date)
  value.setDate(value.getDate() + days)
  return toIso(value)
}

/** 1 = segunda ... 7 = domingo (ISO). */
export function isoWeekday(date: string): number {
  const day = parseIso(date).getDay()
  return day === 0 ? 7 : day
}

export function todayIso(): string {
  return toIso(new Date())
}

/** Agrupa as datas de start a end (inclusive) em semanas de 7 dias, começando no start. */
export function weeksBetween(start: string, end: string): string[][] {
  const weeks: string[][] = []
  let cursor = start
  while (cursor <= end) {
    const week: string[] = []
    for (let i = 0; i < 7; i++) {
      week.push(cursor)
      cursor = addDays(cursor, 1)
    }
    weeks.push(week)
  }
  return weeks
}

const longFormat = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
const shortFormat = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' })

export function formatLong(date: string): string {
  return longFormat.format(parseIso(date))
}

export function formatShort(date: string): string {
  return shortFormat.format(parseIso(date)).replace('.', '')
}

export function dayNumber(date: string): number {
  return parseIso(date).getDate()
}

export function describeWashDays(days: number[]): string {
  const names = WEEKDAYS.filter((d) => days.includes(d.iso)).map((d) => d.short)
  if (names.length <= 1) return names.join('')
  return names.slice(0, -1).join(', ') + ' e ' + names[names.length - 1]
}
