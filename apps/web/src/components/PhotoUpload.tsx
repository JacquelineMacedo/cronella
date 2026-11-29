import { useEffect, useId, useRef, useState } from 'react'
import { shrinkImage } from '../lib/image'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
const MAX_RAW_BYTES = 25 * 1024 * 1024 // foto original do celular
const MAX_BYTES = 5 * 1024 * 1024      // limite da API, depois de reduzir

type PhotoUploadProps = {
  currentUrl?: string
  file: File | null
  removed: boolean
  onChange: (file: File | null, removed: boolean) => void
  error?: string
}

/** Foto do pote com recorte previsível (quadrado, object-fit cover), troca e remoção. */
export function PhotoUpload({ currentUrl, file, removed, onChange, error }: PhotoUploadProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const shown = preview ?? (removed ? null : currentUrl ?? null)
  const message = localError ?? error

  async function pick(selected: File | undefined) {
    if (!selected) return
    // Validação rápida no navegador; a API confere de novo pelos bytes do arquivo.
    if (!ACCEPTED.includes(selected.type)) {
      setLocalError('Use uma foto em JPG, PNG ou WEBP.')
      return
    }
    if (selected.size > MAX_RAW_BYTES) {
      setLocalError('Essa foto é grande demais. Tente outra.')
      return
    }
    // Fotos de celular costumam passar de 5 MB: reduz para 1600 px antes de enviar.
    const reduced = await shrinkImage(selected)
    if (reduced.size > MAX_BYTES) {
      setLocalError('A foto deve ter no máximo 5 MB.')
      return
    }
    setLocalError(null)
    onChange(reduced, false)
  }

  return (
    <div className="field">
      <span className="field__label" id={`${inputId}-label`}>Foto do pote <span className="field__optional">(opcional)</span></span>
      <div className={`photo-upload ${shown ? 'photo-upload--filled' : ''}`}>
        <div className="photo-upload__frame">
          {shown ? (
            <img src={shown} alt="Prévia da foto do pote" className="photo-upload__img" />
          ) : (
            <div className="photo-upload__placeholder" aria-hidden="true">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                <rect x="7" y="7" width="10" height="14" rx="3" />
                <path d="M9 7V4.5h6V7M10 12h4" />
              </svg>
            </div>
          )}
        </div>
        <div className="photo-upload__actions">
          <label htmlFor={inputId} className="btn btn--secondary btn--small">
            <span>{shown ? 'Trocar foto' : 'Escolher foto'}</span>
          </label>
          <input
            ref={inputRef}
            id={inputId}
            className="visually-hidden"
            type="file"
            accept={ACCEPTED.join(',')}
            aria-describedby={`${inputId}-hint`}
            aria-labelledby={`${inputId}-label`}
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              void pick(file)
            }}
          />
          {shown && (
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={() => {
                setLocalError(null)
                onChange(null, Boolean(currentUrl))
              }}
            >
              <span>Remover</span>
            </button>
          )}
          <p className="field__hint" id={`${inputId}-hint`}>JPG, PNG ou WEBP, até 5 MB.</p>
        </div>
      </div>
      {message && <p className="field__error" role="alert">{message}</p>}
    </div>
  )
}
