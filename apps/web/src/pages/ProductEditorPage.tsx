import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ProductForm } from '../components/ProductForm'
import { useToast } from '../components/Toast'
import { ErrorState, Loading, PageTitle } from '../components/ui'
import { api } from '../lib/api'
import type { Product } from '../lib/api'

export function ProductEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const isNew = !id
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (id) api.getProduct(id).then(setProduct, (e: Error) => setError(e.message))
  }, [id])

  return (
    <div className="page page--narrow">
      <PageTitle eyebrow="Prateleira" title={isNew ? 'Adicionar produto' : 'Editar produto'}>
        <p>{isNew ? 'Cadastre o produto e escolha a etapa dele no cronograma.' : 'Ajuste o que quiser e salve.'}</p>
      </PageTitle>

      {error ? (
        <ErrorState message={error} onRetry={() => navigate(0)} />
      ) : !isNew && !product ? (
        <Loading />
      ) : (
        <ProductForm
          initial={product ?? undefined}
          submitLabel={isNew ? 'Salvar na prateleira' : 'Salvar alterações'}
          onCancel={() => navigate('/app/prateleira')}
          onSubmit={async (input) => {
            if (isNew) {
              const created = await api.createProduct(input)
              toast.success(`${created.name} está na sua prateleira.`)
            } else if (id) {
              await api.updateProduct(id, input)
              toast.success('Produto atualizado.')
            }
            navigate('/app/prateleira')
          }}
        />
      )}
    </div>
  )
}
