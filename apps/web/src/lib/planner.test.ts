import { describe, expect, it } from 'vitest'
import { plan } from './planner'

// Espelha RoutinePlannerTest.java para garantir que a prévia segue as mesmas regras da API.
const WED = '2026-12-02'
const MWS = [1, 3, 6]
const H = { id: 'h', category: 'HYDRATION' as const }
const N = { id: 'n', category: 'NUTRITION' as const }
const R = { id: 'r', category: 'RECONSTRUCTION' as const }

describe('planejador (prévia)', () => {
  it('começa na segunda e gera uma sessão por dia de lavagem', () => {
    const p = plan(WED, 4, MWS, [H])
    expect(p.startDate).toBe('2026-11-30')
    expect(p.sessions).toHaveLength(12)
  })

  it('alterna hidratação e nutrição começando pela hidratação', () => {
    expect(plan(WED, 1, MWS, [N, H]).sessions.map((s) => s.category)).toEqual(['HYDRATION', 'NUTRITION', 'HYDRATION'])
  })

  it('reconstrução no máximo 1 vez a cada 2 semanas, no último dia de lavagem', () => {
    const recon = plan(WED, 4, MWS, [H, N, R]).sessions.filter((s) => s.category === 'RECONSTRUCTION')
    expect(recon.map((s) => s.date)).toEqual(['2026-12-12', '2026-12-26'])
  })

  it('sem reconstrução automática com 1 lavagem por semana', () => {
    const p = plan(WED, 4, [6], [H, R])
    expect(p.sessions.some((s) => s.category === 'RECONSTRUCTION')).toBe(false)
    expect(p.warnings.some((w) => w.includes('1 lavagem por semana'))).toBe(true)
  })

  it('sem hidratação nem nutrição os outros dias são só lavagem', () => {
    expect(plan(WED, 2, MWS, [R]).sessions.map((s) => s.category)).toEqual([undefined, undefined, undefined, undefined, undefined, 'RECONSTRUCTION'])
  })

  it('revezamento pela ordem de cadastro', () => {
    const H2 = { id: 'h2', category: 'HYDRATION' as const }
    expect(plan(WED, 1, MWS, [H, H2]).sessions.map((s) => s.productId)).toEqual(['h', 'h2', 'h'])
  })
})
