"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowLeftRight, X } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

export type ComparisonSelection = {
  id: string
  name: string
  slug: string
  imageUrl: string | null
  brand: string | null
  sku: string | null
  shortDescription: string | null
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
      if (current.length >= 3) return current
      return [...current, product]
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
  const isSelected = products.some((item) => item.id === product.id)
  const isFull = products.length >= 3 && !isSelected

  return (
    <button
      aria-pressed={isSelected}
      className="product-compare-button"
      disabled={isFull}
      onClick={() => toggleProduct(product)}
      type="button"
    >
      <ArrowLeftRight aria-hidden="true" />
      {isSelected ? 'Đã chọn' : isFull ? 'Đã đủ 3 sản phẩm' : 'So sánh'}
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

  return (
    <aside aria-label="Danh sách sản phẩm đang chọn để so sánh" className="compare-tray">
      <div className="compare-tray-content">
        <div className="compare-tray-list">
          <p className="compare-tray-heading">So sánh <strong>{products.length}/3</strong></p>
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
