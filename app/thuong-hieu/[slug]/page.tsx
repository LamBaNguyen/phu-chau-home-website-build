import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { brandLogoUrl, publicImageUrl, type Category, type Product } from '@/lib/catalog'
import { ProductCard } from '@/components/storefront/product-card'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'
import { mapProductComparisonTypes } from '@/lib/product-comparison'

type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { slug } = await params; const supabase = await createClient(); const { data } = await supabase.from('brands').select('name,description,seo_title,seo_description').eq('slug', slug).eq('is_published', true).maybeSingle(); return data ? { title: data.seo_title || data.name, description: data.seo_description || data.description || undefined } : { title: 'Không tìm thấy thương hiệu' } }
export default async function BrandDetailPage({ params }: Props) {
  const { slug } = await params; const supabase = await createClient()
  const [{ data: brand }, { data: categories }, { data: products }, { data: setting }] = await Promise.all([
    supabase.from('brands').select('id,name,slug,logo_path,cover_path,description,country_of_origin,website').eq('slug', slug).eq('is_published', true).maybeSingle(),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true),
    supabase.from('products').select('id,name,slug,sku,short_description,main_image_path,price,brand_id,is_featured,is_new_arrival,is_best_selling,brands(name,slug)').eq('is_published', true).order('created_at', { ascending: false }).limit(48),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  if (!brand) notFound()
  const phone = (setting?.setting_value as { phone?: string } | undefined)?.phone
  const allCategories = (categories ?? []) as Category[]
  const rootCategories = allCategories.filter((category) => !category.parent_id)
  const brandProducts = (products ?? []).filter((product) => product.brand_id === brand.id) as Product[]
  const { data: productCategoryLinks } = brandProducts.length
    ? await supabase.from('product_categories').select('product_id,category_id').in('product_id', brandProducts.map((product) => product.id))
    : { data: [] }
  const comparisonTypesByProduct = mapProductComparisonTypes(allCategories, productCategoryLinks ?? [])
  return <><SiteHeader categories={rootCategories} phone={phone} /><main className="content-detail shell"><div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><Link href="/thuong-hieu">Thương hiệu</Link><span>/</span><span>{brand.name}</span></div><div className="content-detail-hero">{brand.cover_path && <img src={publicImageUrl(supabase, brand.cover_path) ?? ''} alt="" />}{brandLogoUrl(supabase, brand.logo_path, brand.website) && <img className="content-detail-logo" src={brandLogoUrl(supabase, brand.logo_path, brand.website)!} alt="" />}<p className="eyebrow">THƯƠNG HIỆU ĐƯỢC TUYỂN CHỌN</p><h1>{brand.name}</h1><p>{brand.country_of_origin ? `Xuất xứ ${brand.country_of_origin}` : 'Đối tác của Phú Châu Home'}</p></div><section className="content-richtext"><p>{brand.description || 'Thông tin thương hiệu đang được cập nhật.'}</p>{brand.website && <a className="text-link" href={brand.website} target="_blank" rel="noreferrer">Website thương hiệu ↗</a>}</section><section className="section"><div className="section-heading"><div><p className="eyebrow">BỘ SƯU TẬP</p><h2>Sản phẩm {brand.name}</h2></div></div>{brandProducts.length ? <div className="product-grid">{brandProducts.map((product) => <ProductCard key={product.id} product={product} client={supabase} comparisonTypes={comparisonTypesByProduct.get(product.id) ?? []} />)}</div> : <div className="catalog-empty"><p>Sản phẩm của thương hiệu đang được cập nhật.</p></div>}</section></main><SiteFooter phone={phone} /></>
}
