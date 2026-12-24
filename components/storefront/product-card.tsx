import Image from 'next/image'
import Link from 'next/link'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Product } from '@/lib/catalog'
import { formatReferencePrice, publicImageUrl } from '@/lib/catalog'
import type { ProductComparisonType } from '@/lib/product-comparison'
import { ProductCompareButton } from '@/components/storefront/product-comparison-provider'

export function ProductCard({ product, client, comparisonTypes }: { product: Product; client: SupabaseClient; comparisonTypes: ProductComparisonType[] }) {
  const imageUrl = publicImageUrl(client, product.main_image_path)
  const brand = Array.isArray(product.brands) ? product.brands[0] : product.brands
  const referencePrice = formatReferencePrice(product.price)
  return (
    <article className="product-card">
      <Link className="product-image" href={`/san-pham/${product.slug}`} aria-label={`Xem ${product.name}`}>
        {imageUrl ? <Image src={imageUrl} alt={product.name} fill sizes="(max-width: 640px) 48vw, (max-width: 1024px) 30vw, 25vw" unoptimized /> : <span className="product-image-empty">PHÚ CHÂU HOME</span>}
        {(product.is_featured || product.is_best_selling || product.is_new_arrival) && <span className="product-tags">{product.is_featured && <span className="product-tag">Nổi bật</span>}{product.is_best_selling && <span className="product-tag product-tag-best-selling">Bán chạy</span>}{product.is_new_arrival && <span className="product-tag">Mới</span>}</span>}
      </Link>
      <div className="product-copy">
        <span className="product-brand">{brand?.name ?? ''}</span>
        <h3><Link href={`/san-pham/${product.slug}`}>{product.name}</Link></h3>
        <p>{product.short_description || 'Khám phá chi tiết và nhận tư vấn phù hợp cho không gian của bạn.'}</p>
        <div className="product-card-price">
          <span>Giá thị trường</span>
          <strong>{referencePrice ?? 'Liên hệ báo giá'}</strong>
        </div>
        <div className="product-card-actions">
          <Link className="product-quote" href={`/san-pham/${product.slug}`}>Chi tiết <span aria-hidden="true">↗</span></Link>
          <ProductCompareButton product={{ id: product.id, name: product.name, slug: product.slug, imageUrl, brand: brand?.name ?? null, sku: product.sku, shortDescription: product.short_description, types: comparisonTypes }} />
        </div>
      </div>
    </article>
  )
}
