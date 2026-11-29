import { Link } from 'react-router-dom'
import type { Product } from '../lib/api'
import { categoryClass } from '../lib/categories'
import { CategoryBadge, CategoryIcon } from './ui'

/** Foto do pote, ou um recorte ilustrado (claramente sem foto) quando ela não existe. */
export function ProductPhoto({ product, size = 'md' }: { product: Pick<Product, 'name' | 'photoUrl' | 'category'>; size?: 'sm' | 'md' | 'lg' }) {
  if (product.photoUrl) {
    return <img className={`product-photo product-photo--${size}`} src={product.photoUrl} alt={`Foto do pote: ${product.name}`} loading="lazy" />
  }
  return (
    <div className={`product-photo product-photo--${size} product-photo--empty ${categoryClass(product.category)}`} role="img" aria-label={`${product.name}, sem foto`}>
      <CategoryIcon category={product.category} size={size === 'sm' ? 18 : 28} />
    </div>
  )
}

export function ProductCard({ product, onDelete }: { product: Product; onDelete: (product: Product) => void }) {
  return (
    <article className="product-card" aria-labelledby={`product-${product.id}`}>
      <ProductPhoto product={product} />
      <div className="product-card__body">
        <CategoryBadge category={product.category} label={product.categoryLabel} />
        <h3 className="product-card__name" id={`product-${product.id}`}>{product.name}</h3>
        {product.brand && <p className="product-card__brand">{product.brand}</p>}
        {product.instructions && <p className="product-card__instructions">{product.instructions}</p>}
      </div>
      <div className="product-card__actions">
        <Link className="btn btn--secondary btn--small" to={`/app/prateleira/${product.id}`}>
          <span>Editar</span>
        </Link>
        <button type="button" className="btn btn--ghost btn--small" onClick={() => onDelete(product)}>
          <span>Excluir<span className="visually-hidden"> {product.name}</span></span>
        </button>
      </div>
    </article>
  )
}
