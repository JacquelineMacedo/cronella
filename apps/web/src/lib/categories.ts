import type { Category } from './api'

export const CATEGORIES: { value: Category; label: string; hint: string }[] = [
  { value: 'HYDRATION', label: 'Hidratação', hint: 'Repõe água: máscaras hidratantes' },
  { value: 'NUTRITION', label: 'Nutrição', hint: 'Repõe óleos e lipídios' },
  { value: 'RECONSTRUCTION', label: 'Reconstrução', hint: 'Repõe massa (queratina, proteínas)' },
]

export function categoryLabel(category?: Category | null): string {
  return CATEGORIES.find((c) => c.value === category)?.label ?? 'Só lavagem'
}

export function categoryClass(category?: Category | null): string {
  switch (category) {
    case 'HYDRATION':
      return 'cat--hydration'
    case 'NUTRITION':
      return 'cat--nutrition'
    case 'RECONSTRUCTION':
      return 'cat--reconstruction'
    default:
      return 'cat--wash'
  }
}
