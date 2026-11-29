import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../lib/api'
import type { Category, Product, ProductInput } from '../lib/api'
import { CATEGORIES } from '../lib/categories'
import { PhotoUpload } from './PhotoUpload'
import { Button, CategoryIcon } from './ui'

type ProductFormProps = {
  initial?: Product
  submitLabel: string
  onSubmit: (input: ProductInput) => Promise<void>
  onCancel: () => void
}

export function ProductForm({ initial, submitLabel, onSubmit, onCancel }: ProductFormProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [brand, setBrand] = useState(initial?.brand ?? '')
  const [category, setCategory] = useState<Category | null>(initial?.category ?? null)
  const [instructions, setInstructions] = useState(initial?.instructions ?? '')
  const [photo, setPhoto] = useState<File | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const found: Record<string, string> = {}
    if (!name.trim()) found.name = 'Dê um nome ao produto.'
    if (!category) found.category = 'Escolha hidratação, nutrição ou reconstrução.'
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length > 0 || !category) {
      document.getElementById(found.name ? 'product-name' : 'category-hydration')?.focus()
      return
    }

    setSaving(true)
    try {
      await onSubmit({ name: name.trim(), brand: brand.trim(), category, instructions: instructions.trim(), photo, removePhoto })
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fields)
        setFormError(error.message)
      } else {
        setFormError('Algo deu errado. Tente novamente.')
      }
      setSaving(false)
    }
  }

  return (
    <form className="product-form card" onSubmit={submit} noValidate>
      {formError && <p className="form-error" role="alert">{formError}</p>}

      <div className="field">
        <label className="field__label" htmlFor="product-name">Nome do produto</label>
        <input
          id="product-name"
          className="input"
          value={name}
          maxLength={80}
          autoComplete="off"
          placeholder="Ex.: Máscara Hidratante"
          aria-invalid={Boolean(errors.name) || undefined}
          aria-describedby={errors.name ? 'product-name-error' : undefined}
          onChange={(e) => setName(e.target.value)}
        />
        {errors.name && <p className="field__error" id="product-name-error">{errors.name}</p>}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="product-brand">Marca <span className="field__optional">(opcional)</span></label>
        <input id="product-brand" className="input" value={brand} maxLength={60} autoComplete="off" onChange={(e) => setBrand(e.target.value)} />
      </div>

      <fieldset className="field" aria-describedby={errors.category ? 'category-error' : undefined}>
        <legend className="field__label">Etapa do cronograma</legend>
        <div className="category-picker">
          {CATEGORIES.map((option) => (
            <label key={option.value} className={`category-option cat--${option.value.toLowerCase()} ${category === option.value ? 'is-selected' : ''}`}>
              <input
                id={`category-${option.value.toLowerCase()}`}
                type="radio"
                name="category"
                value={option.value}
                checked={category === option.value}
                onChange={() => setCategory(option.value)}
              />
              <CategoryIcon category={option.value} size={22} />
              <span className="category-option__label">{option.label}</span>
              <span className="category-option__hint">{option.hint}</span>
            </label>
          ))}
        </div>
        <p className="field__hint">Você escolhe a etapa. A Cronella não lê rótulos nem analisa fotos.</p>
        {errors.category && <p className="field__error" id="category-error">{errors.category}</p>}
      </fieldset>

      <PhotoUpload
        currentUrl={initial?.photoUrl}
        file={photo}
        removed={removePhoto}
        error={errors.photo}
        onChange={(file, removed) => {
          setPhoto(file)
          setRemovePhoto(removed)
        }}
      />

      <div className="field">
        <label className="field__label" htmlFor="product-instructions">Como usar <span className="field__optional">(opcional)</span></label>
        <textarea
          id="product-instructions"
          className="input input--area"
          rows={3}
          maxLength={600}
          placeholder="Ex.: aplicar no comprimento e deixar agir por 10 minutos"
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
        />
      </div>

      <div className="form-actions">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>Cancelar</Button>
        <Button type="submit" loading={saving}>{submitLabel}</Button>
      </div>
    </form>
  )
}
