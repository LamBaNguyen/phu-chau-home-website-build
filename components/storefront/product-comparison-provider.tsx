"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowLeftRight, X } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { getSharedComparisonTypes, type ProductComparisonType } from '@/lib/product-comparison'

export type ComparisonSelection = {
  id: string
  name: string
  slug: string
  imageUrl: string | null
  brand: string | null
  sku: string | null
  shortDescription: string | null
  types: ProductComparisonType[]
}

type ComparisonContextValue = {
  products: ComparisonSelection[]
  toggleProduct: (product: ComparisonSelection) => void
  removeProduct: (productId: string) => void
  clearProducts: () => void
}

const ComparisonContext = createContext<ComparisonContextValue | null>(null)

export function ProductComparisonProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [products, setProducts] = useState<ComparisonSelection[]>([])

  const toggleProduct = useCallback((product: ComparisonSelection) => {
    setProducts((current) => {
      if (current.some((item) => item.id === product.id)) {
        return current.filter((item) => item.id !== product.id)
      }
      const normalizedProduct = { ...product, types: product.types ?? [] }
      if (current.length >= 3 || !normalizedProduct.types.length) return current
      const nextSelection = [...current, normalizedProduct]
      if (!getSharedComparisonTypes(nextSelection).length) return current
      return nextSelection
    })
  }, [])

  const removeProduct = useCallback((productId: string) => {
    setProducts((current) => current.filter((item) => item.id !== productId))
  }, [])

  const clearProducts = useCallback(() => setProducts([]), [])
  const value = useMemo(() => ({ products, toggleProduct, removeProduct, clearProducts }), [products, toggleProduct, removeProduct, clearProducts])

  return (
    <ComparisonContext.Provider value={value}>
      {children}
      {pathname !== '/so-sanh' && <ProductComparisonTray products={products} removeProduct={removeProduct} clearProducts={clearProducts} />}
    </ComparisonContext.Provider>
  )
}

export function useProductComparison() {
  const context = useContext(ComparisonContext)
  if (!context) throw new Error('useProductComparison must be used inside ProductComparisonProvider')
  return context
}

export function ProductCompareButton({ product }: { product: ComparisonSelection }) {
  const { products, toggleProduct } = useProductComparison()
  const comparisonProduct = { ...product, types: product.types ?? [] }
  const isSelected = products.some((item) => item.id === product.id)
  const isFull = products.length >= 3 && !isSelected
  const sharedTypes = getSharedComparisonTypes([...products, comparisonProduct])
  const isCompatible = isSelected || (comparisonProduct.types.length > 0 && (products.length === 0 || sharedTypes.length > 0))
  const disabled = !isSelected && (isFull || !isCompatible)
  const disabledReason = isFull
    ? 'Danh sách đã đủ 3 sản phẩm.'
    : !comparisonProduct.types.length
      ? 'Cần cập nhật loại sản phẩm trước khi so sánh.'
      : !isCompatible
        ? `Chỉ có thể so sánh cùng loại${getSharedComparisonTypes(products).length ? `: ${getSharedComparisonTypes(products).map((type) => type.name).join(', ')}` : ''}.`
        : undefined

  return (
    <button
      aria-label={`${isSelected ? 'Bỏ chọn' : 'So sánh'} ${product.name}${disabledReason ? `. ${disabledReason}` : ''}`}
      aria-pressed={isSelected}
      className="product-compare-button"
      disabled={disabled}
      onClick={() => toggleProduct(comparisonProduct)}
      title={disabledReason}
      type="button"
    >
      <ArrowLeftRight aria-hidden="true" />
      {isSelected ? 'Đã chọn' : isFull ? 'Đã đủ 3 sản phẩm' : !comparisonProduct.types.length ? 'Chưa phân loại' : !isCompatible ? 'Khác loại' : 'So sánh'}
    </button>
  )
}

function ProductComparisonTray({
  products,
  removeProduct,
  clearProducts,
}: {
  products: ComparisonSelection[]
  removeProduct: (productId: string) => void
  clearProducts: () => void
}) {
  if (!products.length) return null
  const sharedTypes = getSharedComparisonTypes(products)

  return (
    <aside aria-label="Danh sách sản phẩm đang chọn để so sánh" className="compare-tray">
      <div className="compare-tray-content">
        <div className="compare-tray-list">
          <p className="compare-tray-heading">So sánh <strong>{products.length}/3</strong>{sharedTypes.length ? <span className="compare-tray-type"> · Loại: <strong>{sharedTypes.map((type) => type.name).join(', ')}</strong></span> : null}</p>
          {products.map((product) => (
            <div className="compare-tray-item" key={product.id}>
              <span title={product.name}>{product.name}</span>
              <button aria-label={`Bỏ ${product.name} khỏi danh sách so sánh`} onClick={() => removeProduct(product.id)} type="button">
                <X aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
        <div className="compare-tray-actions">
          {products.length < 2 ? <span className="compare-tray-hint">Chọn thêm 1 sản phẩm để bắt đầu</span> : <Link className="button button-dark" href="/so-sanh">So sánh ngay</Link>}
          <button className="compare-tray-clear" onClick={clearProducts} type="button">Xóa tất cả</button>
        </div>
      </div>
    </aside>
  )
}
