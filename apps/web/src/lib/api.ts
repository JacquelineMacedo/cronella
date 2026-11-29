// Cliente da API /api/v1. A sessão de demonstração é um cookie HttpOnly emitido pela própria
// API; o frontend nunca lê nem guarda o identificador.

export type Category = 'HYDRATION' | 'NUTRITION' | 'RECONSTRUCTION'

export type Product = {
  id: string
  name: string
  brand?: string
  category: Category
  categoryLabel: string
  instructions?: string
  photoUrl?: string
  createdAt: string
  updatedAt: string
}

export type RoutineSession = {
  id: string
  date: string
  category?: Category
  categoryLabel: string
  reason: string
  manual: boolean
  completed: boolean
  product?: Product
  productMissing: boolean
}

export type Routine = {
  planId: string
  startDate: string
  endDate: string
  weeks: number
  washDays: number[]
  sessions: RoutineSession[]
  warnings: string[]
  rules: string[]
}

export type RoutinePreview = {
  startDate: string
  endDate: string
  washDays: number[]
  totalSessions: number
  hydration: number
  nutrition: number
  reconstruction: number
  washOnly: number
  sessions: { date: string; category?: Category; categoryLabel: string; productName?: string; reason: string }[]
  warnings: string[]
  rules: string[]
}

export type Today = {
  date: string
  washDay: boolean
  session?: RoutineSession
  next?: RoutineSession
}

export type ProductInput = {
  name: string
  brand?: string
  category: Category
  instructions?: string
  photo?: File | null
  removePhoto?: boolean
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message)
  }

  get isNetwork() {
    return this.status === 0
  }
}

const BASE = '/api/v1'
let sessionReady: Promise<void> | null = null

export function ensureSession(): Promise<void> {
  if (!sessionReady) {
    sessionReady = raw('GET', '/session').then(
      () => undefined,
      (error) => {
        sessionReady = null
        throw error
      },
    )
  }
  return sessionReady
}

async function raw<T>(method: string, path: string, body?: BodyInit, headers?: HeadersInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(BASE + path, { method, body, headers, credentials: 'same-origin' })
  } catch {
    throw new ApiError(0, 'NETWORK', 'Sem conexão com o servidor. Verifique sua internet e tente de novo.')
  }
  if (response.status === 204) {
    return undefined as T
  }
  const isJson = response.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await response.json() : null
  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.code ?? 'HTTP_' + response.status,
      data?.message ?? 'Algo deu errado. Tente novamente.',
      data?.fields ?? {},
    )
  }
  return data as T
}

async function request<T>(method: string, path: string, body?: BodyInit, headers?: HeadersInit): Promise<T> {
  await ensureSession()
  try {
    return await raw<T>(method, path, body, headers)
  } catch (error) {
    // Sessão expirada pela retenção: cria outra e tenta uma única vez.
    if (error instanceof ApiError && error.code === 'NO_SESSION') {
      sessionReady = null
      await ensureSession()
      return raw<T>(method, path, body, headers)
    }
    throw error
  }
}

const json = (value: unknown) => JSON.stringify(value)
const JSON_HEADERS = { 'Content-Type': 'application/json' }

function productForm(input: ProductInput): FormData {
  const form = new FormData()
  form.set('name', input.name)
  if (input.brand) form.set('brand', input.brand)
  form.set('category', input.category)
  if (input.instructions) form.set('instructions', input.instructions)
  if (input.photo) form.set('photo', input.photo)
  if (input.removePhoto) form.set('removePhoto', 'true')
  return form
}

export const api = {
  listProducts: () => request<Product[]>('GET', '/products'),
  getProduct: (id: string) => request<Product>('GET', `/products/${id}`),
  createProduct: (input: ProductInput) => request<Product>('POST', '/products', productForm(input)),
  updateProduct: (id: string, input: ProductInput) => request<Product>('PUT', `/products/${id}`, productForm(input)),
  deleteProduct: (id: string) => request<void>('DELETE', `/products/${id}`),

  getRoutine: () => request<Routine>('GET', '/routine'),
  previewRoutine: (washDays: number[]) =>
    request<RoutinePreview>('POST', '/routine/preview', json({ washDays }), JSON_HEADERS),
  generateRoutine: (washDays: number[]) => request<Routine>('PUT', '/routine', json({ washDays }), JSON_HEADERS),
  today: (date?: string) => request<Today>('GET', '/routine/today' + (date ? `?date=${date}` : '')),
  editSession: (id: string, change: { category?: Category | null; productId?: string | null }) =>
    request<RoutineSession>('PATCH', `/routine/sessions/${id}`, json(change), JSON_HEADERS),
  completeSession: (id: string, completed: boolean) =>
    request<RoutineSession>('PUT', `/routine/sessions/${id}/completion`, json({ completed }), JSON_HEADERS),
}
