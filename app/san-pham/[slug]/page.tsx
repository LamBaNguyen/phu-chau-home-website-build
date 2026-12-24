import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, Check } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { formatReferencePrice, publicImageUrl, type Product } from '@/lib/catalog'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'
import { InquiryForm } from '@/components/storefront/inquiry-form'
import { ProductCard } from '@/components/storefront/product-card'
import { ProductGallery } from '@/components/storefront/product-gallery'
import { ProductCompareButton } from '@/components/storefront/product-comparison-provider'
import { mapProductComparisonTypes, resolveProductComparisonTypes } from '@/lib/product-comparison'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('products').select('name,short_description,seo_title,seo_description').eq('slug', slug).eq('is_published', true).maybeSingle()
  if (!data) return { title: 'Không tìm thấy sản phẩm' }
  return { title: data.seo_title || data.name, description: data.seo_description || data.short_description || undefined }
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params
  const supabase = await createClient()
  const [productResult, categoriesResult, contactResult] = await Promise.all([
    supabase.from('products').select('id,name,slug,sku,price,brand_id,short_description,description,main_image_path,features,installation_instructions,warranty_information,is_best_selling,brands(name,slug)').eq('slug', slug).eq('is_published', true).maybeSingle(),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  const product = productResult.data
  if (!product) notFound()
  const [{ data: galleryRows }, { data: attributeRows }, { data: categoryRows }] = await Promise.all([
    supabase.from('product_images').select('file_path,alt_text,sort_order').eq('product_id', product.id).order('sort_order'),
    supabase.from('product_attribute_values').select('value,product_attributes(name,unit,value_type)').eq('product_id', product.id),
    supabase.from('product_categories').select('category_id').eq('product_id', product.id),
  ])
  const imagePaths = [product.main_image_path, ...(galleryRows ?? []).map((image) => image.file_path)].filter((path): path is string => Boolean(path))
  const images = [...new Set(imagePaths)].map((path) => ({
    src: publicImageUrl(supabase, path) ?? '',
    alt: galleryRows?.find((image) => image.file_path === path)?.alt_text || product.name,
  })).filter((image) => image.src)
  const categoryIds = (categoryRows ?? []).map((row) => row.category_id)
  const comparisonTypes = resolveProductComparisonTypes(categoriesResult.data ?? [], categoryIds)
  const [{ data: productCategories }, { data: relatedRows }] = await Promise.all([
    categoryIds.length ? supabase.from('categories').select('id,name,slug').in('id', categoryIds).eq('is_published', true) : Promise.resolve({ data: [] }),
    categoryIds.length ? supabase.from('product_categories').select('product_id').in('category_id', categoryIds).neq('product_id', product.id).limit(20) : product.brand_id ? supabase.from('products').select('id').eq('brand_id', product.brand_id).neq('id', product.id).eq('is_published', true).limit(20) : Promise.resolve({ data: [] }),
  ])
  const relatedIds = [...new Set((relatedRows ?? []).map((row) => 'product_id' in row ? row.product_id : row.id))].slice(0, 8)
  const { data: relatedProducts } = relatedIds.length ? await supabase.from('products').select('id,name,slug,sku,short_description,main_image_path,price,brand_id,is_featured,is_new_arrival,is_best_selling,brands(name,slug)').in('id', relatedIds).eq('is_published', true).limit(4) : { data: [] }
  const relatedProductRows = (relatedProducts ?? []) as Product[]
  const { data: relatedCategoryLinks } = relatedProductRows.length
    ? await supabase.from('product_categories').select('product_id,category_id').in('product_id', relatedProductRows.map((item) => item.id))
    : { data: [] }
  const relatedComparisonTypesByProduct = mapProductComparisonTypes(categoriesResult.data ?? [], relatedCategoryLinks ?? [])
  const specifications = (attributeRows ?? []).map((row) => {
    const attribute = Array.isArray(row.product_attributes) ? row.product_attributes[0] : row.product_attributes
    return attribute ? { name: attribute.name, value: row.value, unit: attribute.unit } : null
  }).filter((item): item is { name: string; value: string; unit: string | null } => Boolean(item))
  const contact = (contactResult.data?.setting_value ?? {}) as { phone?: string; zalo?: string }
  const brand = Array.isArray(product.brands) ? product.brands[0] : product.brands
  const referencePrice = formatReferencePrice(product.price)
  const description: string = product.sku?.startsWith('DEMO-') && product.description?.startsWith('Nội dung minh họa.')
    ? 'Sản phẩm mẫu dùng để minh họa danh mục. Thông tin chi tiết sẽ được cập nhật khi có dữ liệu chính thức.'
    : (product.description as string | null) || 'Vui lòng liên hệ để nhận thông tin chi tiết về sản phẩm.'
  const descriptionLines: string[] = description.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)

  return <><SiteHeader categories={categoriesResult.data ?? []} phone={contact.phone} /><main className="product-detail shell">
    <div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><Link href="/san-pham">Sản phẩm</Link><span>/</span><span>{product.name}</span></div>
    <div className="product-detail-layout">
      <ProductGallery images={images} productName={product.name} />
      <section className="product-detail-copy">
        <h1>{product.name}</h1>
        {product.sku && <p className="product-sku">Mã sản phẩm <strong>{product.sku}</strong></p>}
        <div className="quote-panel"><span>Giá thị trường</span><strong>{referencePrice ?? 'Liên hệ báo giá'}</strong><p>{referencePrice ? 'Giá thị trường có thể thay đổi theo cấu hình và thời điểm. Liên hệ để nhận báo giá chính xác.' : 'Để được tư vấn theo nhu cầu và thông tin sản phẩm cập nhật.'}</p>{contact.phone ? <a className="button button-dark" href={`tel:${contact.phone.replace(/\s+/g, '')}`}>Gọi tư vấn <ArrowUpRight aria-hidden="true" /></a> : <a className="button button-dark" href="#tu-van">Yêu cầu tư vấn <ArrowUpRight aria-hidden="true" /></a>}</div>
        <p className="product-short-description">{product.short_description || 'Liên hệ Phú Châu Home để được tư vấn về thông tin sản phẩm, tình trạng hàng và lựa chọn phù hợp.'}</p>
        {(brand?.name || product.is_best_selling) && <div className="product-detail-meta">
          {brand?.name && <Link className="product-detail-brand" href={`/thuong-hieu/${brand.slug}`}>{brand.name}</Link>}
          {product.is_best_selling && <span className="product-tag product-tag-best-selling">Bán chạy</span>}
        </div>}
        {productCategories?.length ? <nav className="product-category-chips" aria-label="Danh mục sản phẩm">{productCategories.map((category) => <Link key={category.id} href={`/danh-muc/${category.slug}`}>{category.name}</Link>)}</nav> : null}
        <div className="product-detail-actions">
          <ProductCompareButton product={{ id: product.id, name: product.name, slug: product.slug, imageUrl: images[0]?.src ?? null, brand: brand?.name ?? null, sku: product.sku, shortDescription: product.short_description, types: comparisonTypes }} />
          {contact.zalo && <a className="zalo-link product-zalo" href={contact.zalo} target="_blank" rel="noreferrer">Tư vấn qua Zalo <ArrowUpRight aria-hidden="true" /></a>}
        </div>
      </section>
    </div>
    <section className="product-detail-info" aria-label="Thông tin sản phẩm">
      {Array.isArray(product.features) && product.features.length > 0 && <div className="product-features"><h2>Điểm nổi bật</h2>{product.features.map((feature: unknown, index: number) => <p key={index}><Check aria-hidden="true" />{typeof feature === 'string' ? feature : JSON.stringify(feature)}</p>)}</div>}
      {specifications.length > 0 && <section className="product-specifications"><h2>Thông số kỹ thuật</h2><dl>{specifications.map((item) => <div key={item.name}><dt>{item.name}</dt><dd>{item.value}{item.unit ? ` ${item.unit}` : ''}</dd></div>)}</dl></section>}
      <div className="product-description">
        <h2>Thông tin sản phẩm</h2>
        {descriptionLines.length > 1 ? <ul className="product-info-list">{descriptionLines.map((line, index) => {
          const separator = line.indexOf(': ')
          const label = separator > 0 ? line.slice(0, separator) : null
          const value = label ? line.slice(separator + 2) : line
          return <li key={index}>{label && <strong>{label}</strong>}<span>{value}</span></li>
        })}</ul> : <p>{description}</p>}
        {product.installation_instructions && <><h3>Hướng dẫn lắp đặt</h3><p>{product.installation_instructions}</p></>}
        {product.warranty_information && <><h3>Thông tin bảo hành</h3><p>{product.warranty_information}</p></>}
      </div>
    </section>
    <Link className="back-link product-detail-back" href="/san-pham"><ArrowLeft aria-hidden="true" /> Quay lại danh mục</Link>
    {relatedProducts?.length ? <section className="section related-products"><div className="section-heading"><div><p className="eyebrow">CÓ THỂ BẠN QUAN TÂM</p><h2>Sản phẩm liên quan</h2></div></div><div className="product-grid">{relatedProductRows.map((item) => <ProductCard key={item.id} product={item} client={supabase} comparisonTypes={relatedComparisonTypesByProduct.get(item.id) ?? []} />)}</div></section> : null}
    <section className="detail-inquiry" id="tu-van"><div><p className="eyebrow">PHÚ CHÂU HOME</p><h2>Cần tư vấn thêm?</h2><p>Để lại thông tin để đội ngũ hỗ trợ bạn chọn đúng sản phẩm.</p></div><InquiryForm productId={product.id} productName={product.name} /></section>
  </main><SiteFooter phone={contact.phone} zalo={contact.zalo} /></>
}
