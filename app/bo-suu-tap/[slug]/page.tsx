import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { type Category, type Product } from '@/lib/catalog'
import { ProductCard } from '@/components/storefront/product-card'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'
import { publicImageUrl } from '@/lib/catalog'
import { mapProductComparisonTypes } from '@/lib/product-comparison'

type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { slug } = await params; const supabase = await createClient(); const { data } = await supabase.from('collections').select('title,description,seo_title,seo_description').eq('slug', slug).eq('status', 'published').maybeSingle(); return data ? { title: data.seo_title || data.title, description: data.seo_description || data.description || undefined } : { title: 'Không tìm thấy bộ sưu tập' } }
export default async function CollectionPage({ params }: Props) {
  const { slug } = await params; const supabase = await createClient()
  const [{ data: collection }, { data: categories }, { data: setting }] = await Promise.all([
    supabase.from('collections').select('id,title,slug,description,cover_path').eq('slug', slug).eq('status', 'published').maybeSingle(),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  if (!collection) notFound()
  const [{ data: relations }, { data: products }] = await Promise.all([
    supabase.from('collection_products').select('product_id,sort_order').eq('collection_id', collection.id).order('sort_order'),
    supabase.from('products').select('id,name,slug,sku,short_description,main_image_path,price,brand_id,is_featured,is_new_arrival,is_best_selling,brands(name,slug)').eq('is_published', true).order('created_at', { ascending: false }).limit(100),
  ])
  const productIds = new Set((relations ?? []).map((row) => row.product_id))
  const items = (products ?? []).filter((product) => productIds.has(product.id)) as Product[]
  const allCategories = (categories ?? []) as Category[]
  const rootCategories = allCategories.filter((category) => !category.parent_id)
  const { data: productCategoryLinks } = items.length
    ? await supabase.from('product_categories').select('product_id,category_id').in('product_id', items.map((product) => product.id))
    : { data: [] }
  const comparisonTypesByProduct = mapProductComparisonTypes(allCategories, productCategoryLinks ?? [])
  const phone = (setting?.setting_value as { phone?: string } | undefined)?.phone
  return <><SiteHeader categories={rootCategories} phone={phone} /><main className="content-index shell"><div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><span>{collection.title}</span></div>{collection.cover_path && <img className="collection-cover" src={publicImageUrl(supabase, collection.cover_path) ?? ''} alt="" />}<p className="eyebrow">BỘ SƯU TẬP PHÚ CHÂU HOME</p><h1>{collection.title}</h1><p className="content-index-intro">{collection.description}</p>{items.length ? <div className="product-grid">{items.map((product) => <ProductCard key={product.id} product={product} client={supabase} comparisonTypes={comparisonTypesByProduct.get(product.id) ?? []} />)}</div> : <div className="catalog-empty"><h2>Sản phẩm đang được cập nhật</h2><p>Thành viên quản trị có thể sắp xếp sản phẩm trong bộ sưu tập.</p></div>}</main><SiteFooter phone={phone} /></>
}
