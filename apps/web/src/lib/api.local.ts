// Versão de PRÉVIA da API: roda inteira no navegador, sem servidor.
// Usada só no build `npm run build:preview` (link para demonstrar no celular antes do deploy).
// Mesmo contrato de ./api.ts e mesmas regras do RoutinePlanner (via ./planner.ts).
// Os dados ficam só neste aparelho (localStorage); as fotos são reduzidas e guardadas como data URL.
import { ApiError } from './api'
import type { Category, Product, ProductInput, Routine, RoutinePreview, RoutineSession, Today } from './api'
import { categoryLabel } from './categories'
import { addDays, todayIso } from './dates'
import { fileToDataUrl, shrinkImage } from './image'
import { RULES, plan } from './planner'

export { ApiError }
export type { Category, Product, ProductInput, Routine, RoutinePreview, RoutineSession, Today }

type StoredSession = { id: string; date: string; category?: Category; productId?: string; reason: string; manual: boolean; completed: boolean }
type Store = { products: Product[]; plan?: { id: string; startDate: string; weeks: number; washDays: number[]; sessions: StoredSession[] } }

const KEY = 'cronella-previa-v1'
const WEEKS = 4
let memory: Store = { products: [] }

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) memory = JSON.parse(raw)
  } catch {
    /* sem localStorage: segue em memória */
  }
  return memory
}

function save(store: Store) {
  memory = store
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
  } catch {
    throw new ApiError(507, 'STORAGE_FULL', 'O espaço deste navegador acabou. Exclua um produto ou use fotos menores.')
  }
}

const delay = () => new Promise((r) => setTimeout(r, 180)) // dá tempo de ver os estados de carregamento
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))

function validate(input: ProductInput) {
  const fields: Record<string, string> = {}
  if (!input.name?.trim()) fields.name = 'Dê um nome ao produto.'
  if (!input.category) fields.category = 'Escolha hidratação, nutrição ou reconstrução.'
  if (Object.keys(fields).length) throw new ApiError(400, 'VALIDATION', 'Confira os campos destacados.', fields)
}

async function photoData(file?: File | null): Promise<string | undefined> {
  if (!file) return undefined
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new ApiError(415, 'UPLOAD_TYPE', 'Use uma foto em JPG, PNG ou WEBP.')
  }
  return fileToDataUrl(await shrinkImage(file, 900, 0.82))
}

function getProduct(store: Store, id: string): Product {
  const product = store.products.find((p) => p.id === id)
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Produto não encontrado.')
  return product
}

function toSession(row: StoredSession, store: Store): RoutineSession {
  const product = row.productId ? store.products.find((p) => p.id === row.productId) : undefined
  return {
    id: row.id,
    date: row.date,
    category: row.category,
    categoryLabel: categoryLabel(row.category),
    reason: row.reason,
    manual: row.manual,
    completed: row.completed,
    product,
    productMissing: Boolean(row.category) && !product,
  }
}

function requirePlan(store: Store) {
  if (!store.plan) throw new ApiError(404, 'NO_PLAN', 'Você ainda não gerou seu cronograma.')
  return store.plan
}

function refs(store: Store) {
  return store.products.map((p) => ({ id: p.id, category: p.category }))
}

export function ensureSession(): Promise<void> {
  load()
  return Promise.resolve()
}

export const api = {
  async listProducts() {
    await delay()
    return load().products
  },
  async getProduct(id: string) {
    await delay()
    return getProduct(load(), id)
  },
  async createProduct(input: ProductInput) {
    validate(input)
    const store = load()
    const now = new Date().toISOString()
    const product: Product = {
      id: uid(),
      name: input.name.trim(),
      brand: input.brand?.trim() || undefined,
      category: input.category,
      categoryLabel: categoryLabel(input.category),
      instructions: input.instructions?.trim() || undefined,
      photoUrl: await photoData(input.photo),
      createdAt: now,
      updatedAt: now,
    }
    save({ ...store, products: [...store.products, product] })
    await delay()
    return product
  },
  async updateProduct(id: string, input: ProductInput) {
    validate(input)
    const store = load()
    const current = getProduct(store, id)
    const photoUrl = input.photo ? await photoData(input.photo) : input.removePhoto ? undefined : current.photoUrl
    const updated: Product = {
      ...current,
      name: input.name.trim(),
      brand: input.brand?.trim() || undefined,
      category: input.category,
      categoryLabel: categoryLabel(input.category),
      instructions: input.instructions?.trim() || undefined,
      photoUrl,
      updatedAt: new Date().toISOString(),
    }
    save({ ...store, products: store.products.map((p) => (p.id === id ? updated : p)) })
    await delay()
    return updated
  },
  async deleteProduct(id: string) {
    const store = load()
    getProduct(store, id)
    save({ ...store, products: store.products.filter((p) => p.id !== id) })
    await delay()
  },

  async getRoutine(): Promise<Routine> {
    await delay()
    const store = load()
    const p = requirePlan(store)
    const sessions = p.sessions.map((s) => toSession(s, store))
    const warnings = [...plan(p.startDate, p.weeks, p.washDays, refs(store)).warnings]
    if (sessions.some((s) => s.productMissing)) {
      warnings.push('Algum produto do plano foi excluído. Escolha outro no dia ou gere o cronograma de novo.')
    }
    return { planId: p.id, startDate: p.startDate, endDate: addDays(p.startDate, p.weeks * 7 - 1), weeks: p.weeks, washDays: p.washDays, sessions, warnings, rules: RULES }
  },
  async previewRoutine(washDays: number[]): Promise<RoutinePreview> {
    await delay()
    const store = load()
    const result = plan(todayIso(), WEEKS, washDays, refs(store))
    const count = (c?: Category) => result.sessions.filter((s) => s.category === c).length
    return {
      startDate: result.startDate,
      endDate: addDays(result.startDate, WEEKS * 7 - 1),
      washDays: [...washDays].sort((a, b) => a - b),
      totalSessions: result.sessions.length,
      hydration: count('HYDRATION'),
      nutrition: count('NUTRITION'),
      reconstruction: count('RECONSTRUCTION'),
      washOnly: count(undefined),
      sessions: result.sessions.map((s) => ({
        date: s.date,
        category: s.category,
        categoryLabel: categoryLabel(s.category),
        productName: store.products.find((p) => p.id === s.productId)?.name,
        reason: s.reason,
      })),
      warnings: result.warnings,
      rules: result.rules,
    }
  },
  async generateRoutine(washDays: number[]): Promise<Routine> {
    const store = load()
    if (store.products.length === 0) throw new ApiError(422, 'NO_PRODUCTS', 'Cadastre pelo menos um produto antes de gerar o cronograma.')
    if (washDays.length === 0) throw new ApiError(400, 'NO_WASH_DAYS', 'Escolha pelo menos um dia de lavagem.')
    const result = plan(todayIso(), WEEKS, washDays, refs(store))
    save({
      ...store,
      plan: {
        id: store.plan?.id ?? uid(),
        startDate: result.startDate,
        weeks: WEEKS,
        washDays: [...new Set(washDays)].sort((a, b) => a - b),
        sessions: result.sessions.map((s) => ({ id: uid(), ...s, manual: false, completed: false })),
      },
    })
    return api.getRoutine()
  },
  async today(date?: string): Promise<Today> {
    await delay()
    const store = load()
    const p = requirePlan(store)
    const day = date ?? todayIso()
    const current = p.sessions.find((s) => s.date === day)
    const next = p.sessions.find((s) => s.date > day)
    return { date: day, washDay: Boolean(current), session: current && toSession(current, store), next: next && toSession(next, store) }
  },
  async editSession(id: string, change: { category?: Category | null; productId?: string | null }) {
    const store = load()
    const p = requirePlan(store)
    const row = p.sessions.find((s) => s.id === id)
    if (!row) throw new ApiError(404, 'SESSION_NOT_FOUND', 'Dia não encontrado no cronograma.')
    let category = change.category ?? undefined
    if (change.productId) {
      const product = getProduct(store, change.productId)
      category = product.category
    }
    const updated: StoredSession = {
      ...row,
      category,
      productId: change.productId ?? undefined,
      reason: category ? 'Ajustado por você' : 'Ajustado por você: só lavagem',
      manual: true,
    }
    save({ ...store, plan: { ...p, sessions: p.sessions.map((s) => (s.id === id ? updated : s)) } })
    await delay()
    return toSession(updated, load())
  },
  async completeSession(id: string, completed: boolean) {
    const store = load()
    const p = requirePlan(store)
    const row = p.sessions.find((s) => s.id === id)
    if (!row) throw new ApiError(404, 'SESSION_NOT_FOUND', 'Dia não encontrado no cronograma.')
    const updated = { ...row, completed }
    save({ ...store, plan: { ...p, sessions: p.sessions.map((s) => (s.id === id ? updated : s)) } })
    await delay()
    return toSession(updated, load())
  },
}
