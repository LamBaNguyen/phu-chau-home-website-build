"use client"

import Image from 'next/image'
import Link from 'next/link'
import useSWR from 'swr'
import { ArrowLeftRight, ArrowUpRight, X } from 'lucide-react'
import { useProductComparison } from '@/components/storefront/product-comparison-provider'
import type { ProductComparisonType } from '@/lib/product-comparison'

type ComparisonAttribute = { name: string; value: string; unit: string | null; sortOrder: number }
type ComparedProduct = {
  id: string
  name: string
  slug: string
  sku: string | null
  shortDescription: string | null
  imageUrl: string | null
  brand: string | null
  price: number | null
  warranty: string | null
  features: string[]
  attributes: ComparisonAttribute[]
  types: ProductComparisonType[]
}
type ComparisonResponse = { products: ComparedProduct[] }
type ComparisonFetchError = Error & { code?: string }

async function fetchComparison(url: string): Promise<ComparisonResponse> {
  const response = await fetch(url, { cache: 'no-store' })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const error = new Error(result?.error || 'Không thể tải thông tin so sánh.') as ComparisonFetchError
    error.code = result?.code
    throw error
  }
  return result
}

function formatPrice(price: number | null) {
  if (price === null || !Number.isFinite(price)) return 'Liên hệ báo giá'
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(price)
}

export function ProductComparisonView() {
  const { products: selectedProducts, removeProduct, clearProducts } = useProductComparison()
  const ids = selectedProducts.map((product) => product.id)
  const key = ids.length >= 2 ? `/api/products/compare?ids=${encodeURIComponent(ids.join(','))}` : null
  const { data, error, isLoading } = useSWR<ComparisonResponse>(key, fetchComparison)
  const products = data?.products ?? []
  const attributeRows = Array.from(new Map(products.flatMap((product) => product.attributes).map((attribute) => [attribute.name.trim().toLocaleLowerCase('vi'), attribute])).values())
    .sort((left, right) => left.sortOrder - right.sortOrder || left.name.localeCompare(right.name, 'vi'))

  return (
    <main className="comparison-page shell">
      <div className="breadcrumb"><Link href="/"><span>Trang chủ</span></Link><span>/</span><Link href="/san-pham"><span>Sản phẩm</span></Link><span>/</span><span>So sánh</span></div>
      <header className="comparison-heading">
        <div>
          <p className="eyebrow">PHÚ CHÂU HOME · CHỌN ĐÚNG SẢN PHẨM</p>
          <h1>So sánh sản phẩm</h1>
          <p>Đặt thông tin cạnh nhau để tìm lựa chọn phù hợp cho không gian của bạn.</p>
        </div>
        {selectedProducts.length > 0 && <button className="comparison-clear" onClick={clearProducts} type="button">Xóa danh sách</button>}
      </header>

      {selectedProducts.length < 2 ? (
        <section className="comparison-prompt" aria-live="polite">
          <div className="comparison-prompt-mark"><ArrowLeftRight aria-hidden="true" /></div>
          <h2>{selectedProducts.length ? 'Chọn thêm một sản phẩm' : 'Bắt đầu bằng cách chọn sản phẩm'}</h2>
          <p>{selectedProducts.length ? `Bạn đã chọn “${selectedProducts[0].name}”. Hãy chọn thêm ít nhất một sản phẩm để xem bảng đối chiếu.` : 'Chọn tối đa 3 sản phẩm trong danh mục. Danh sách sẽ được giữ khi bạn tiếp tục duyệt trang này.'}</p>
          {selectedProducts.length > 0 && <div className="comparison-selected-preview"><span>{selectedProducts[0].name}</span><button aria-label={`Bỏ ${selectedProducts[0].name} khỏi danh sách`} onClick={() => removeProduct(selectedProducts[0].id)} type="button"><X aria-hidden="true" /></button></div>}
          <Link className="button button-dark" href="/san-pham">Chọn sản phẩm <ArrowUpRight aria-hidden="true" /></Link>
        </section>
      ) : isLoading ? (
        <p className="comparison-status" role="status">Đang tải thông tin sản phẩm…</p>
      ) : error && (error as ComparisonFetchError).code ? (
        <section className="comparison-prompt comparison-status-error" role="alert">
          <h2>{(error as ComparisonFetchError).code === 'unclassified' ? 'Thiếu loại sản phẩm' : 'Sản phẩm khác loại'}</h2>
          <p>{(error as ComparisonFetchError).code === 'unclassified' ? 'Chỉ những sản phẩm đã được phân loại mới có thể đưa vào so sánh.' : 'Danh sách này không có loại sản phẩm chung. Hãy bỏ một sản phẩm để tiếp tục với các sản phẩm cùng loại.'}</p>
          <div className="comparison-selected-preview">
            {selectedProducts.map((product) => <span key={product.id}>{product.name}<button aria-label={`Bỏ ${product.name} khỏi danh sách`} onClick={() => removeProduct(product.id)} type="button"><X aria-hidden="true" /></button></span>)}
          </div>
          <button className="button button-dark" onClick={clearProducts} type="button">Xóa danh sách</button>
        </section>
      ) : error ? (
        <p className="comparison-status comparison-status-error" role="alert">Không tải được dữ liệu so sánh. Vui lòng thử tải lại trang.</p>
      ) : products.length < 2 ? (
        <section className="comparison-prompt" role="status">
          <h2>Một số sản phẩm không còn hiển thị</h2>
          <p>Danh sách chỉ hiển thị sản phẩm đang được xuất bản. Hãy bỏ sản phẩm đã ngừng hiển thị và chọn lại.</p>
          <Link className="button button-dark" href="/san-pham">Quay lại danh mục</Link>
        </section>
      ) : (
        <>
          {products.length < ids.length && <p className="comparison-notice" role="status">Một số sản phẩm đã ngừng hiển thị nên không xuất hiện trong bảng.</p>}
          <div className="comparison-table-scroll" role="region" aria-label="Bảng so sánh thông tin sản phẩm" tabIndex={0}>
            <table className="comparison-table">
              <thead>
                <tr>
                  <th className="comparison-row-label" scope="col">Thông tin</th>
                  {products.map((product) => (
                    <th className="comparison-product-heading" key={product.id} scope="col">
                      <div className="comparison-product-card">
                        <button className="comparison-remove" aria-label={`Bỏ ${product.name} khỏi danh sách so sánh`} onClick={() => removeProduct(product.id)} type="button"><X aria-hidden="true" /></button>
                        <Link className="comparison-product-image" href={`/san-pham/${product.slug}`} aria-label={`Xem chi tiết ${product.name}`}>
                          {product.imageUrl ? <Image alt={product.name} fill sizes="160px" src={product.imageUrl} unoptimized /> : <span>PHÚ CHÂU HOME</span>}
                        </Link>
                        <Link className="comparison-product-name" href={`/san-pham/${product.slug}`}>{product.name}</Link>
                        <Link className="comparison-product-link" href={`/san-pham/${product.slug}`}>Xem chi tiết <ArrowUpRight aria-hidden="true" /></Link>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <ComparisonRow label="Loại sản phẩm" products={products} value={(product) => product.types.map((type) => type.name).join(', ') || 'Chưa cập nhật'} />
                <ComparisonRow label="Thương hiệu" products={products} value={(product) => product.brand || 'Chưa cập nhật'} />
                <ComparisonRow label="Mã sản phẩm" products={products} value={(product) => product.sku || 'Chưa cập nhật'} />
                <ComparisonRow label="Giá tham khảo" products={products} value={(product) => formatPrice(product.price)} />
                <ComparisonRow label="Mô tả ngắn" products={products} value={(product) => product.shortDescription || 'Chưa cập nhật'} />
                {attributeRows.length ? attributeRows.map((attribute) => (
                  <ComparisonRow key={attribute.name} label={attribute.name} products={products} value={(product) => {
                    const match = product.attributes.find((item) => item.name.trim().toLocaleLowerCase('vi') === attribute.name.trim().toLocaleLowerCase('vi'))
                    return match ? `${match.value}${match.unit ? ` ${match.unit}` : ''}` : 'Chưa cập nhật'
                  }} />
                )) : <ComparisonRow label="Thông số kỹ thuật" products={products} value={() => 'Chưa cập nhật'} />}
                <ComparisonRow label="Bảo hành" products={products} value={(product) => product.warranty || 'Chưa cập nhật'} />
                <tr>
                  <th className="comparison-row-label" scope="row">Điểm nổi bật</th>
                  {products.map((product) => <td key={product.id}>{product.features.length ? <ul className="comparison-feature-list">{product.features.map((feature, index) => <li key={`${product.id}-${index}`}>{feature}</li>)}</ul> : <span className="comparison-missing">Chưa cập nhật</span>}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="comparison-footnote">Thông tin được lấy từ dữ liệu sản phẩm hiện có. Giá và thông số chưa cập nhật sẽ được ghi rõ để bạn tiện xác nhận với Phú Châu Home.</p>
        </>
      )}
    </main>
  )
}

function ComparisonRow({
  label,
  products,
  value,
}: {
  label: string
  products: ComparedProduct[]
  value: (product: ComparedProduct) => string
}) {
  return (
    <tr>
      <th className="comparison-row-label" scope="row">{label}</th>
      {products.map((product) => {
        const cellValue = value(product)
        return <td className={cellValue === 'Chưa cập nhật' ? 'comparison-missing' : ''} key={product.id}>{cellValue}</td>
      })}
    </tr>
  )
}
