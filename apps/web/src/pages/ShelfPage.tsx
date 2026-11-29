import { useCallback, useEffect, useState } from 'react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ProductCard } from '../components/ProductCard'
import { useToast } from '../components/Toast'
import { ButtonLink, EmptyState, ErrorState, Loading, PageTitle, Stepper } from '../components/ui'
import { api } from '../lib/api'
import type { Product } from '../lib/api'

export function ShelfPage() {
  const toast = useToast()
  const [products, setProducts] = useState<Product[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(() => {
    setError(null)
    api.listProducts().then(setProducts, (e: Error) => setError(e.message))
  }, [])

  useEffect(load, [load])

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      await api.deleteProduct(toDelete.id)
      setProducts((list) => list?.filter((p) => p.id !== toDelete.id) ?? null)
      toast.success(`${toDelete.name} saiu da prateleira.`)
      setToDelete(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível excluir.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="page">
      <Stepper current={1} />
      <PageTitle eyebrow="Passo 1" title="Sua prateleira">
        <p>Os produtos que você tem em casa, cada um com a sua etapa.</p>
      </PageTitle>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : products === null ? (
        <Loading label="Carregando sua prateleira…" />
      ) : products.length === 0 ? (
        <EmptyState
          title="Vamos organizar seus cuidados?"
          action={<ButtonLink to="/app/prateleira/novo">Adicionar produto</ButtonLink>}
        >
          <p>Comece cadastrando a máscara que você mais usa. Pode ser com foto do pote.</p>
        </EmptyState>
      ) : (
        <>
          <div className="toolbar">
            <p className="toolbar__count">{products.length} {products.length === 1 ? 'produto' : 'produtos'}</p>
            <ButtonLink to="/app/prateleira/novo">Adicionar produto</ButtonLink>
          </div>
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} onDelete={setToDelete} />
            ))}
          </div>
          <div className="next-step">
            <p>Prateleira pronta?</p>
            <ButtonLink to="/app/dias" variant="secondary">Escolher dias de lavagem</ButtonLink>
          </div>
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Excluir produto?"
        message={toDelete ? `${toDelete.name} e a foto dele serão apagados. Os dias do cronograma com esse produto vão pedir outro.` : ''}
        confirmLabel="Excluir"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
