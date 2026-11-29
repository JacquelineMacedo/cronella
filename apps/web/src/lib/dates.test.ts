import { describe, expect, it } from 'vitest'
import { addDays, describeWashDays, isoWeekday, weeksBetween } from './dates'

describe('datas do cronograma', () => {
  it('soma dias atravessando o mês', () => {
    expect(addDays('2026-11-30', 2)).toBe('2026-12-02')
  })

  it('usa o padrão ISO de dia da semana (segunda = 1, domingo = 7)', () => {
    expect(isoWeekday('2026-11-30')).toBe(1)
    expect(isoWeekday('2026-12-06')).toBe(7)
  })

  it('quebra 4 semanas a partir da segunda', () => {
    const weeks = weeksBetween('2026-11-30', '2026-12-27')
    expect(weeks).toHaveLength(4)
    expect(weeks[0][0]).toBe('2026-11-30')
    expect(weeks[3][6]).toBe('2026-12-27')
  })

  it('descreve os dias de lavagem em português', () => {
    expect(describeWashDays([6, 1, 3])).toBe('seg, qua e sáb')
    expect(describeWashDays([2])).toBe('ter')
  })
})
